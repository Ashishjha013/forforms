"use client";
import { MagneticButton } from "~/components/magnetic-button";

import { useForm, type SubmitHandler } from "react-hook-form";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiErrorCode } from "~/lib/api-error";
import { trpc } from "~/trpc/client";
import { cn } from "~/lib/utils";

import { Field, FieldDescription, FieldGroup, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { authDestination, useSession } from "~/hooks/api/auth";

type LoginFormValues = {
  email: string;
  password: string;
};

export function LoginForm({ className, ...props }: React.ComponentProps<"div">) {
  const { changeSession } = useSession();
  const client = trpc.useUtils().client;
  const [feedback, setFeedback] = useState("");
  const [destination, setDestination] = useState("/dashboard");
  useEffect(() => setDestination(authDestination()), []);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit: SubmitHandler<LoginFormValues> = async (values) => {
    setFeedback("");
    try {
      await changeSession(
        () =>
          client.auth.signInUserWithEmailAndPassword.mutate({
            email: values.email,
            password: values.password,
          }),
        destination,
      );
    } catch (error) {
      const code = apiErrorCode(error);
      setFeedback(
        code === "UNAUTHORIZED" ? "Invalid email or password." : "Unable to sign in. Please retry.",
      );
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <header className="city-form-heading">
        <h1>Welcome back.</h1>
        <p>Sign in to your ForForms workspace.</p>
      </header>
      <form onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              className="min-h-11"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              required
              {...register("email", { required: true })}
            />
          </Field>
          <Field>
            <div className="flex items-center">
              <FieldLabel htmlFor="password">Password</FieldLabel>
            </div>
            <Input
              id="password"
              className="min-h-11"
              type="password"
              autoComplete="current-password"
              required
              {...register("password", { required: true })}
            />
          </Field>
          <Field>
            {feedback && (
              <p role="alert" className="text-destructive">
                {feedback}
              </p>
            )}
            <MagneticButton type="submit" className="min-h-11" disabled={isSubmitting}>
              {isSubmitting ? "Signing in..." : "Sign in"} <ArrowRight aria-hidden="true" />
            </MagneticButton>
            <FieldDescription className="text-center">
              Don&apos;t have an account?{" "}
              <Link href={"/signup?next=" + encodeURIComponent(destination)}>Sign up</Link>
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form>
    </div>
  );
}
