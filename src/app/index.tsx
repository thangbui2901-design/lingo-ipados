import { Redirect } from 'expo-router';
import React from 'react';

/**
 * Always launch into the animated Splash Welcome screen, which automatically
 * plays the playful Lingo intro and Warp-Zooms straight into Home.
 */
export default function IndexGate() {
  return <Redirect href="/welcome" />;
}
