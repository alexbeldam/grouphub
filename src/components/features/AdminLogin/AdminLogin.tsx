import { ArrowLeft, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { FormNotice } from "@/components/commons/FormNotice/FormNotice";
import { ThemeToggle } from "@/components/features/ThemeToggle/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  adminLoginSchema,
  emptyAdminLoginValues,
  type AdminLoginValues,
} from "@/utils/adminLoginSchema";

interface AdminLoginProps {
  expired: boolean;
  onSignIn: (email: string, password: string) => Promise<void>;
}

export function AdminLogin({ expired, onSignIn }: AdminLoginProps) {
  const { t } = useTranslation();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: emptyAdminLoginValues,
  });

  const submit = handleSubmit(async ({ email, password }) => {
    setHasFailed(false);

    try {
      await onSignIn(email, password);
    } catch {
      setHasFailed(true);
    }
  });

  const PasswordIcon = isPasswordVisible ? EyeOff : Eye;

  return (
    <div className='relative flex min-h-dvh flex-col items-center gap-4 px-4 py-6'>
      <div className='absolute top-1 right-1'>
        <ThemeToggle />
      </div>
      <p className='mt-6 text-2xl font-bold'>
        {t("app.nameStart")}
        <span className='text-primary'>{t("app.nameAccent")}</span>
        {t("app.nameEnd")}{" "}
        <span className='text-sm font-medium text-muted-foreground'>{t("admin.suffix")}</span>
      </p>
      <form
        onSubmit={submit}
        aria-busy={isSubmitting}
        className='flex w-[min(400px,100%)] flex-col gap-4 rounded-lg border border-border bg-card p-5'
      >
        <h1 className='text-lg font-semibold'>{t("admin.login.title")}</h1>
        {hasFailed ? (
          <FormNotice variant='danger'>{t("admin.login.failed")}</FormNotice>
        ) : expired ? (
          <FormNotice variant='danger'>{t("admin.login.sessionExpired")}</FormNotice>
        ) : null}
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='admin-email'>{t("admin.login.email")}</Label>
          <Input
            id='admin-email'
            type='email'
            autoComplete='username'
            required
            disabled={isSubmitting}
            {...register("email")}
            className='h-11'
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='admin-password'>{t("admin.login.password")}</Label>
          <InputGroup className='h-11'>
            <InputGroupInput
              id='admin-password'
              type={isPasswordVisible ? "text" : "password"}
              autoComplete='current-password'
              required
              disabled={isSubmitting}
              {...register("password")}
              className='h-11'
            />
            <InputGroupAddon align='inline-end'>
              <Button
                type='button'
                variant='ghost'
                disabled={isSubmitting}
                aria-label={t(
                  isPasswordVisible ? "admin.login.hidePassword" : "admin.login.showPassword",
                )}
                onClick={() => setIsPasswordVisible((visible) => !visible)}
                className='size-11'
              >
                <PasswordIcon size={20} aria-hidden='true' />
              </Button>
            </InputGroupAddon>
          </InputGroup>
        </div>
        <Button
          type='submit'
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className='h-11 w-full gap-2 font-semibold'
        >
          {isSubmitting ? (
            <>
              <LoaderCircle
                size={16}
                aria-hidden='true'
                className='animate-spin motion-reduce:animate-none'
              />
              {t("admin.login.submitting")}
            </>
          ) : (
            t("admin.login.submit")
          )}
        </Button>
      </form>
      <Button asChild variant='ghost' className='h-11 gap-2'>
        <Link to='/'>
          <ArrowLeft size={20} aria-hidden='true' />
          {t("admin.backToDirectory")}
        </Link>
      </Button>
    </div>
  );
}
