"use client";

import React, { useEffect } from "react";

function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof React.Fragment> & {
  attribute?: string;
  defaultTheme?: string;
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
}) {
  useEffect(() => {
    // Force dark mode
    document.documentElement.classList.add("dark");
  }, []);

  return <>{children}</>;
}

export { ThemeProvider };
