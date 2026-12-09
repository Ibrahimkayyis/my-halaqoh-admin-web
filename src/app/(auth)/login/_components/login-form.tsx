"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff } from "lucide-react";

import {
  loginSchema,
  type LoginFormInput,
  type LoginFormValues,
} from "@/features/auth/schemas/login.schema";
import { login } from "@/features/auth/actions/auth.actions";
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const { t } = useTranslation("auth");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const errorMessage = useAuthStore((s) => s.errorMessage);

  const { control, handleSubmit } = useForm<LoginFormInput, unknown, LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "", rememberMe: false },
  });

  async function onSubmit(values: LoginFormValues) {
    setIsSubmitting(true);
    await login(values.identifier, values.password, values.rememberMe);
    setIsSubmitting(false);

    const status = useAuthStore.getState().status;
    if (status === "authenticated") {
      router.push("/dashboard");
    }
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {t("login.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("login.subtitle")}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <Controller
            name="identifier"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="login-identifier">{t("login.identifierLabel")}</FieldLabel>
                <Input
                  {...field}
                  id="login-identifier"
                  placeholder={t("login.identifierPlaceholder")}
                  aria-invalid={fieldState.invalid}
                  autoComplete="username"
                  className="h-11 rounded-xl text-base px-3.5"
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="password"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="login-password">{t("login.passwordLabel")}</FieldLabel>
                </div>
                <div className="relative">
                  <Input
                    {...field}
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("login.passwordPlaceholder")}
                    aria-invalid={fieldState.invalid}
                    autoComplete="current-password"
                    className="h-11 rounded-xl text-base px-3.5 pr-12"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-11 w-11 px-3 text-muted-foreground hover:text-foreground cursor-pointer"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-5 w-5" aria-hidden="true" />
                    )}
                    <span className="sr-only">
                      {showPassword ? "Sembunyikan sandi (Hide password)" : "Tampilkan sandi (Show password)"}
                    </span>
                  </Button>
                </div>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="rememberMe"
            control={control}
            render={({ field }) => (
              <div className="flex items-start gap-2.5 pt-0.5">
                <input
                  id="login-remember-me"
                  type="checkbox"
                  checked={Boolean(field.value)}
                  onChange={(e) => field.onChange(e.target.checked)}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border border-input bg-background accent-[#115D69] dark:accent-[#14B8A6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#115D69]/40 dark:focus-visible:ring-[#14B8A6]/40 cursor-pointer"
                />
                <label
                  htmlFor="login-remember-me"
                  className="select-none cursor-pointer leading-tight"
                >
                  <span className="block text-sm font-medium text-foreground">
                    {t("login.rememberMe")}
                  </span>
                  <span className="block text-xs text-muted-foreground mt-0.5">
                    {t("login.rememberMeHint")}
                  </span>
                </label>
              </div>
            )}
          />
          {errorMessage && (
            <p role="alert" aria-live="assertive" className="text-sm font-medium text-destructive">
              {errorMessage}
            </p>
          )}
          <Button
            type="submit"
            className="w-full h-11 rounded-xl text-base font-semibold transition-all shadow-md active:scale-[0.99] cursor-pointer"
            disabled={isSubmitting}
          >
            {isSubmitting ? t("login.submitting") : t("login.submitBtn")}
          </Button>

          <p className="text-center text-xs text-muted-foreground pt-1" suppressHydrationWarning>
            {t("login.notAdminPrompt")}{" "}
            <Link
              href="/"
              className="font-semibold text-[#115D69] dark:text-[#14B8A6] hover:underline transition-colors"
              suppressHydrationWarning
            >
              {t("login.backToHome")}
            </Link>
          </p>
        </FieldGroup>
      </form>
    </div>
  );
}