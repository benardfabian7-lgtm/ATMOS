import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const localClock = (instant: Date) => new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(instant);
  const currentTime = `${date}T${localClock(now)}`;
  const hourlyTimes = Array.from({ length: 24 }, (_, index) => {
    const instant = new Date(now.getTime() + index * 60 * 60 * 1000);
    const localDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(instant);
    return `${localDate}T${localClock(instant)}`;
  });
  const forecastDays = Array.from({ length: 7 }, (_, index) => {
    const instant = new Date(`${date}T12:00:00Z`);
    instant.setUTCDate(instant.getUTCDate() + index);
    return instant.toISOString().slice(0, 10);
  });

  await page.route("https://api.open-meteo.com/**", async (route) => {
    await route.fulfill({
      json: {
        timezone: "Europe/London",
        timezone_abbreviation: "GMT",
        utc_offset_seconds: 0,
        current: {
          time: currentTime,
          temperature_2m: 20,
          apparent_temperature: 19,
          relative_humidity_2m: 55,
          wind_speed_10m: 36,
          wind_direction_10m: 210,
          precipitation: 0,
          weather_code: 0,
          surface_pressure: 1013,
        },
        hourly: {
          time: hourlyTimes,
          temperature_2m: hourlyTimes.map(() => 20),
          precipitation_probability: hourlyTimes.map(() => 0),
          weather_code: hourlyTimes.map(() => 0),
        },
        daily: {
          time: forecastDays,
          temperature_2m_max: forecastDays.map(() => 22),
          temperature_2m_min: forecastDays.map(() => 12),
          precipitation_probability_max: forecastDays.map(() => 0),
          weather_code: forecastDays.map(() => 0),
          sunrise: forecastDays.map((day) => `${day}T06:30`),
          sunset: forecastDays.map((day) => `${day}T20:00`),
        },
      },
    });
  });
  await page.route("https://air-quality-api.open-meteo.com/**", async (route) => {
    await route.fulfill({
      json: { current: { european_aqi: 12, pm2_5: 4.2, pm10: 8.1 } },
    });
  });
  await page.route("https://api.weather.gov/**", async (route) => {
    await route.fulfill({ json: { features: [] } });
  });
});

test("renders the weather workspace", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/ATMOS 5.0/);
  await expect(page.getByRole("button", { name: /London/i })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("20°C");
});

test("opens location search and focuses its search field", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /London/i }).first().click();
  await expect(page.getByRole("dialog", { name: "Search locations" })).toBeVisible();
  await expect(page.getByPlaceholder("Search city or region")).toBeFocused();
});

test("settings scroll independently and lock the page behind the drawer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).last().click();

  const dialog = page.getByRole("dialog", { name: "Settings" });
  const content = dialog.locator(".settings-content");
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("button", { name: "Close settings" })).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");

  const dimensions = await content.evaluate((element) => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));
  expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.clientHeight);

  await content.hover();
  await page.mouse.wheel(0, 550);
  await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

  const panelBox = await dialog.locator(".settings-panel").boundingBox();
  if (panelBox && panelBox.x > 0) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(20, Math.floor(page.viewportSize()!.height / 2));
    await page.mouse.wheel(0, 550);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  await expect(page.getByRole("button", { name: "Settings" }).last()).toBeFocused();
});

test("theme and measurement units persist and update the dashboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).last().click();
  const dialog = page.getByRole("dialog", { name: "Settings" });

  await dialog.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator(".atmos-shell")).toHaveAttribute("data-theme", "dark");
  await dialog.getByRole("button", { name: "Fahrenheit · °F" }).click();
  await dialog.getByRole("button", { name: "Miles per hour · mph" }).click();
  await dialog.getByRole("button", { name: "24-hour time" }).click();
  await dialog.getByRole("button", { name: "Reduce motion" }).click();
  await expect(page.locator(".hero-card h1")).toContainText("68°F");
  await expect(page.locator(".measurement-grid")).toContainText("22 mph");
  await expect(page.locator('[aria-label="Local time in London"]')).not.toContainText(/AM|PM/);
  await expect(page.locator("html")).toHaveClass(/reduced-motion/);

  await dialog.getByRole("button", { name: "Close settings" }).click();
  await page.reload();
  await expect(page.locator(".atmos-shell")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".hero-card h1")).toContainText("68°F");
  await expect(page.locator("html")).toHaveClass(/reduced-motion/);
});

test("the header favorites control saves and reflects the selected place", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero-card h1")).toContainText("20°C");
  await expect(page.getByRole("button", { name: "Settings", exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Favorites", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "Favorites" });
  await expect(dialog.getByRole("heading", { name: "London" })).toBeVisible();
  await dialog.getByRole("button", { name: "Add current location" }).click();
  await expect(page.getByRole("button", { name: "Favorites", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog).toContainText("Your current place is saved.");

  await dialog.getByRole("button", { name: "Close favorites" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Favorites", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("favorite places show cached weather and load when selected", async ({ page }) => {
  await page.route("https://geocoding-api.open-meteo.com/**", async (route) => {
    await route.fulfill({
      json: {
        results: [{
          id: 2988507,
          name: "Paris",
          admin1: "Ile-de-France",
          country: "France",
          country_code: "FR",
          latitude: 48.8566,
          longitude: 2.3522,
          timezone: "Europe/Paris",
        }],
      },
    });
  });
  await page.goto("/");
  await expect(page.locator(".hero-card h1")).toContainText("20°C");
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await page.getByRole("button", { name: "Add current location" }).click();
  await page.getByRole("button", { name: "Close favorites" }).click();

  await page.getByRole("button", { name: /London/i }).first().click();
  const search = page.getByRole("dialog", { name: "Search locations" });
  await page.getByPlaceholder("Search city or region").fill("Paris");
  await search.getByRole("button", { name: /Paris/i }).click();
  await expect(page.getByRole("button", { name: /Paris/i })).toBeVisible();

  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  const favorites = page.getByRole("dialog", { name: "Favorites" });
  const london = favorites.locator(".favorite-place").filter({ hasText: "London" });
  await expect(london).toContainText("20°C");
  await expect(london).toContainText("Cached observation");
  await london.locator(".favorite-place-select").click();
  await expect(favorites).toBeHidden();
  await expect(page.getByRole("button", { name: /London/i })).toBeVisible();
});

test("favorites can be managed and reset preserves them", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /London/i }).first().click();
  await page.getByRole("button", { name: "Save current location" }).click();
  await page.getByRole("button", { name: "Close search" }).click();
  await page.getByRole("button", { name: "Settings" }).last().click();

  const dialog = page.getByRole("dialog", { name: "Settings" });
  const favorites = dialog.locator(".settings-favorites-list");
  await expect(favorites).toContainText("London");
  await dialog.getByRole("button", { name: "Dark", exact: true }).click();

  page.on("dialog", (confirmation) => confirmation.accept());
  await dialog.getByRole("button", { name: "Reset preferences to defaults" }).click();
  await expect(page.locator(".atmos-shell")).toHaveAttribute("data-theme", "auto");
  await expect(favorites).toContainText("London");

  await favorites.getByRole("button", { name: "Remove London from favorites" }).click();
  await expect(favorites).toHaveCount(0);
});

test("the app uses ATMOS branding and its own favicon", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".brand-logo")).toHaveAttribute("aria-label", "ATMOS");
  await expect(page.locator('link[rel="icon"][href*="icon.svg"]')).toHaveCount(1);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /ATMOS 5\.0/);
  const openGraphImage = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(openGraphImage).toContain("opengraph-image");
  const imageResponse = await page.request.get(openGraphImage!);
  expect(imageResponse.ok()).toBeTruthy();
  expect(imageResponse.headers()["content-type"]).toContain("image/png");
  await expect(page.getByRole("button", { name: "Open Next.js Dev Tools" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Settings", exact: true })).toHaveCount(1);
});

test("the native share action sends ATMOS metadata", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        localStorage.setItem("atmos:test-share", JSON.stringify(data));
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await dialog.getByRole("button", { name: "Share ATMOS" }).click();
  await expect(dialog.locator(".settings-share-status")).toContainText("local preview");
  const sharedData = await page.evaluate(() => JSON.parse(localStorage.getItem("atmos:test-share") ?? "null"));
  expect(sharedData).toMatchObject({
    title: "ATMOS — Weather, beautifully understood",
    url: "http://127.0.0.1:3000/",
  });
});

test("sharing copies the public page URL when native sharing is unavailable", async ({ page, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: "http://127.0.0.1:3000",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await dialog.getByRole("button", { name: "Share ATMOS" }).click();
  await expect(dialog.locator(".settings-share-status")).toContainText("Local preview URL copied.");
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("http://127.0.0.1:3000/");
});

test("privacy controls clear local ATMOS data after confirmation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await page.getByRole("button", { name: "Add current location" }).click();
  await page.getByRole("button", { name: "Close favorites" }).click();
  await page.getByRole("button", { name: "Settings" }).click();

  page.on("dialog", (confirmation) => confirmation.accept());
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await dialog.getByRole("button", { name: "Clear local ATMOS data" }).click();
  await expect(dialog.locator(".settings-message")).toContainText("Local ATMOS data cleared.");
  await expect(page.getByRole("button", { name: "Favorites", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("atmos:favorites"))).toBeNull();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("atmos:search-history"))).toBeNull();
});
test("location permission denial is explained without breaking the dashboard", async ({ page, context }) => {
  await page.goto("/");
  await context.grantPermissions([], { origin: "http://127.0.0.1:3000" });
  await page.getByRole("button", { name: "Settings" }).last().click();
  await page.getByRole("button", { name: "Use my current location" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Location access was not granted" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("20°C");
});

test("automatically selects the location when permission is already granted", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"], { origin: "http://127.0.0.1:3000" });
  await context.setGeolocation({ latitude: 40.7128, longitude: -74.006 });
  await page.route("https://nominatim.openstreetmap.org/**", async (route) => {
    await route.fulfill({ json: { address: { city: "Test City", country: "Test Country" } } });
  });

  await page.goto("/");
  await expect(page.getByRole("button", { name: /Test City/i })).toBeVisible();
});
