import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#18251d",
        forest: "#1d3b2d",
        deep: "#142b20",
        green: "#1b8d4d",
        lime: "#a4d92f",
        limeDark: "#8dd10e",
        mint: "#e5f5e9",
        line: "#e6ece8",
        muted: "#718078",
        amber: "#a66b13",
        red: "#b83b43",
        blue: "#3b6ea5",
      },
      boxShadow: {
        card: "0 10px 30px rgba(26,60,39,.07)",
      },
    },
  },
  plugins: [],
};

export default config;
