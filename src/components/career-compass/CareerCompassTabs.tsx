"use client";

export type CareerCompassTab = "home" | "today" | "report" | "learn" | "programs";

// Navigation is now rendered by CareerCompassShell (desktop left sidebar + mobile floating bar).
const CareerCompassTabs = ({ active: _active }: { active?: CareerCompassTab }) => null;

export default CareerCompassTabs;
