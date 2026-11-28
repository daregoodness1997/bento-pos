import { memo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { AppInput, EyeFilledIcon, EyeSlashFilledIcon, Field } from 'components';
import { useAuth, useStore } from 'context';
import { loginSchema, userSchema } from 'schemas/forms';
import type { LoginValues, UserValues } from 'schemas/forms';

const Auth = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<LoginValues>({
    defaultValues: { email: '', password: '' },
    resolver: zodResolver(loginSchema),
  });
  const setupForm = useForm<UserValues>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'Owner',
      pin: '',
    },
    resolver: zodResolver(userSchema),
  });
  const { login, bootstrapOwner } = useAuth();
  const { data } = useStore();
  const navigate = useNavigate();
  const hasUsers = data.users.length > 0;

  const handleFormSubmit = (values: LoginValues) => {
    setError('');
    if (!login(values.email, values.password)) {
      setError('Those details do not match this register.');
      return;
    }
    navigate('/app');
  };

  const handleBootstrap = (values: UserValues) => {
    setError('');
    if (
      !bootstrapOwner({
        name: values.name,
        email: values.email,
        password: values.password,
        pin: values.pin,
      })
    ) {
      setError('Could not create the owner account.');
      return;
    }
    navigate('/app/setup');
  };

  const showingSetup = !hasUsers || mode === 'setup';
  const setupErrors = setupForm.formState.errors;

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-brand">
          <span className="auth-brand__mark">B</span>
          <span className="auth-brand__name">BentoPOS</span>
        </div>

        <div className="auth-statement">
          <h1>Service starts at the counter.</h1>
          <p>
            Build tickets, take payment, and keep the line moving from one
            focused workspace.
          </p>
        </div>

        <div className="auth-ticket">
          <div className="ticket-eyebrow">
            <span>Fast checkout</span>
            <span>Reliable records</span>
          </div>
          <div className="auth-ticket__line">
            <span>Sales, stock, and debts</span>
            <span>In one place</span>
          </div>
          <div className="auth-ticket__line">
            <span>Role-based access</span>
            <span>Owner control</span>
          </div>
          <div className="auth-ticket__line">
            <span>Receipts and reports</span>
            <span>Ready</span>
          </div>
          <div className="auth-ticket__total">
            <span>Your register</span>
            <span>Ready for service</span>
          </div>
        </div>
      </aside>

      <section className="auth-panel">
        {showingSetup ? (
          <form
            className="auth-form"
            noValidate
            onSubmit={setupForm.handleSubmit(handleBootstrap)}
          >
            <h2>Create owner account</h2>
            <p className="auth-form__subtitle">
              Set up the first account to start using this register.
            </p>

            <div className="auth-field">
              <Field label="Name" error={setupErrors.name?.message}>
                <div className="auth-input-wrap">
                  <AppInput
                    aria-label="Name"
                    id="owner-name"
                    isInvalid={Boolean(setupErrors.name)}
                    placeholder="Owner name"
                    type="text"
                    {...setupForm.register('name', {
                      onChange: () => setError(''),
                    })}
                  />
                </div>
              </Field>
            </div>
            <div className="auth-field">
              <Field label="Email" error={setupErrors.email?.message}>
                <div className="auth-input-wrap">
                  <AppInput
                    aria-label="Owner email"
                    autoComplete="email"
                    id="owner-email"
                    isInvalid={Boolean(setupErrors.email)}
                    placeholder="owner@business.com"
                    type="email"
                    {...setupForm.register('email', {
                      onChange: () => setError(''),
                    })}
                  />
                </div>
              </Field>
            </div>
            <div className="auth-field">
              <Field label="Password" error={setupErrors.password?.message}>
                <div className="auth-input-wrap">
                  <AppInput
                    aria-label="Owner password"
                    autoComplete="new-password"
                    id="owner-password"
                    isInvalid={Boolean(setupErrors.password)}
                    placeholder="Create a password"
                    type="password"
                    {...setupForm.register('password', {
                      onChange: () => setError(''),
                    })}
                  />
                </div>
              </Field>
            </div>
            <div className="auth-field">
              <Field label="PIN" error={setupErrors.pin?.message}>
                <div className="auth-input-wrap">
                  <AppInput
                    aria-label="Owner PIN"
                    id="owner-pin"
                    inputMode="numeric"
                    isInvalid={Boolean(setupErrors.pin)}
                    maxLength={4}
                    placeholder="4-digit PIN"
                    type="password"
                    {...setupForm.register('pin', {
                      onChange: () => setError(''),
                    })}
                  />
                </div>
              </Field>
            </div>

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <button className="auth-submit" type="submit">
              Create owner account
            </button>
            {hasUsers && (
              <button
                className="pin-account"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
                type="button"
              >
                Back to sign in
              </button>
            )}
          </form>
        ) : (
          <form
            className="auth-form"
            noValidate
            onSubmit={handleSubmit(handleFormSubmit)}
          >
            <h2>Start your shift</h2>
            <p className="auth-form__subtitle">
              Sign in to open your register.
            </p>

            <div className="auth-field">
              <Field label="Email" error={errors.email?.message}>
                <div className="auth-input-wrap">
                  <AppInput
                    aria-label="Email"
                    autoComplete="email"
                    classNames={{
                      inputWrapper:
                        'h-[46px] min-h-[46px] border-[#2c3b3d] bg-[#11191b] data-[hover=true]:border-[#ffb020]',
                    }}
                    id="email"
                    isInvalid={Boolean(errors.email)}
                    placeholder="you@bento.pos"
                    type="email"
                    {...register('email', { onChange: () => setError('') })}
                  />
                </div>
              </Field>
            </div>

            <div className="auth-field">
              <Field label="Password" error={errors.password?.message}>
                <div className="auth-input-wrap">
                  <AppInput
                    aria-label="Password"
                    autoComplete="current-password"
                    classNames={{
                      input: 'pr-11',
                      inputWrapper:
                        'h-[46px] min-h-[46px] border-[#2c3b3d] bg-[#11191b] data-[hover=true]:border-[#ffb020]',
                    }}
                    id="password"
                    isInvalid={Boolean(errors.password)}
                    placeholder="Enter your password"
                    type={isVisible ? 'text' : 'password'}
                    {...register('password', { onChange: () => setError('') })}
                  />
                  <button
                    aria-label={isVisible ? 'Hide password' : 'Show password'}
                    className="auth-toggle"
                    onClick={() => setIsVisible((current) => !current)}
                    type="button"
                  >
                    {isVisible ? <EyeSlashFilledIcon /> : <EyeFilledIcon />}
                  </button>
                </div>
              </Field>
            </div>

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <button className="auth-submit" type="submit">
              Open register
            </button>

            <div className="auth-meta">
              <span>BentoPOS v4.6</span>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};

export default memo(Auth);
