import type { AppProps } from 'next/app';
import Head from 'next/head';
import '@/styles/globals.css';
import { DataProvider } from '@/lib/data-context';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>Akuntansi AI - Voice Accounting</title>
        <meta name="description" content="Aplikasi akuntansi dengan input suara dan AI" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <DataProvider>
        <Component {...pageProps} />
      </DataProvider>
    </>
  );
}
