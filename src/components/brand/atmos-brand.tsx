import { AtmosLogo } from "@/components/brand/atmos-logo";

interface AtmosBrandProps {
  className?: string;
}

export function AtmosBrand({ className = "" }: AtmosBrandProps) {
  return (
    <div className={`atmos-brand ${className}`.trim()}>
      <AtmosLogo className="atmos-brand-symbol" />
      <span className="atmos-brand-type">
        <strong>ATMOS</strong>
        <small>WEATHER INTELLIGENCE</small>
      </span>
    </div>
  );
}
