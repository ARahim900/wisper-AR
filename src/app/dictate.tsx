// The address wisperar://dictate opens the app and starts listening at
// once. Point the Action Button (or Back Tap) at it through a Shortcut.

import { Redirect } from "expo-router";

export default function DictateLink() {
  return <Redirect href={{ pathname: "/", params: { start: "1" } }} />;
}
