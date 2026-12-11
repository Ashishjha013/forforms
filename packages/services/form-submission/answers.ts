import { z } from "zod";

type AnswerType = "TEXT" | "NUMBER" | "EMAIL" | "YES_NO" | "PASSWORD";

const email = z.email();
const decimal = /^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/;

export function isBlankAnswer(value: string | undefined) {
  return value === undefined || value.trim().length === 0;
}

export function answerError(type: AnswerType, value: string): string | undefined {
  if (isBlankAnswer(value)) return "Enter an answer.";
  switch (type) {
    case "EMAIL":
      if (!email.safeParse(value).success) return "Enter a valid email address.";
      break;
    case "NUMBER":
      if (!decimal.test(value) || !Number.isFinite(Number(value))) return "Enter a valid number.";
      break;
    case "YES_NO":
      if (value !== "yes" && value !== "no") return "Choose Yes or No.";
      break;
  }
}
