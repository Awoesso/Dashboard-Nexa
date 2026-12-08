import type { CSSProperties } from "react";

type SkeletonProps = {
  className?: string;
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
  variant?: "text" | "rect" | "circle";
  animated?: boolean;
  style?: CSSProperties;
};

const Skeleton = ({
  className = "",
  width,
  height,
  radius,
  variant = "rect",
  animated = true,
  style,
}: SkeletonProps) => {
  const dimensionStyles: CSSProperties = {
    ...(width !== undefined && { width }),
    ...(height !== undefined && { height }),
    ...(radius !== undefined && { borderRadius: radius }),
    ...(!animated && { animation: "none" }),
  };

  return (
    <div
      aria-hidden="true"
      className={`skeleton skeleton--${variant} ${className}`}
      style={{ ...dimensionStyles, ...style }}
    />
  );
};

export default Skeleton;