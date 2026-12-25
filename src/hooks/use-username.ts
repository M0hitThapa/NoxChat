import { nanoid } from "nanoid";
import { useEffect, useState } from "react";

const ADJECTIVES = [
  "amber", "bold", "brave", "bright", "calm", "clever", "cosmic", "crimson",
  "curious", "daring", "electric", "fierce", "fuzzy", "gentle", "golden",
  "happy", "hidden", "icy", "jolly", "lucky", "lunar", "mellow", "mighty",
  "misty", "nimble", "noble", "quiet", "rapid", "rusty", "silent", "silver",
  "sleepy", "sneaky", "solar", "stormy", "swift", "velvet", "wandering",
  "wild", "witty",
];
const ANIMALS = [
  "badger", "bear", "beaver", "bison", "cheetah", "cobra", "crane", "crow",
  "deer", "dolphin", "eagle", "falcon", "ferret", "fox", "gecko", "hawk",
  "hedgehog", "heron", "jaguar", "koala", "lemur", "leopard", "lion", "lynx",
  "mantis", "moose", "narwhal", "octopus", "orca", "otter", "owl", "panda",
  "panther", "penguin", "rabbit", "raccoon", "raven", "tiger", "turtle",
  "wolf",
];
const STORAGE_KEY = "chat_username";

const pick = (words: string[]) =>
  words[Math.floor(Math.random() * words.length)];

// The suffix keeps two people with the same words apart
const generateUsername = () =>
  `${pick(ADJECTIVES)}-${pick(ANIMALS)}-${nanoid(4)}`;

export const useUserName = () => {
  const [username, setUsername] = useState("");

  useEffect(() => {
    const main = () => {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setUsername(stored);
        return;
      }
      const generated = generateUsername();
      localStorage.setItem(STORAGE_KEY, generated);
      setUsername(generated);
    };
    main();
  }, []);

  return {username}
};
