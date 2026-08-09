// Trailing momentum for scrub cursors/crosshairs/tooltips across every
// chart — looser than a default UI spring so it visibly lags behind a fast
// cursor sweep instead of snapping.
export const LAG_SPRING = { stiffness: 220, damping: 24, mass: 0.6 };
