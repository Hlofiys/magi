import "@/styles/globals.css";
import type { AppProps } from "next/app";
import ErrorBoundary from "@/components/error/ErrorBoundary";
import ErrorToast from "@/components/error/ErrorToast";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ErrorBoundary>
      <Component {...pageProps} />
      <ErrorToast />
    </ErrorBoundary>
  );
}
