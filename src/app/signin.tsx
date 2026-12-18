import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';

import { Alert, AlertText, Body, Button, Card, Divider, FormField, Gap, Heading, Screen, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useFonts } from '@/theme/text-size';

/*
 * Native port of the web's pages/SignIn.jsx.
 *
 * Step 1: email → the backend emails a 6-character code.
 * Step 2: code → signed in; the session is kept in secure storage so the
 * user is still signed in next time they open the app.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^[A-Z0-9]{6}$/;

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

export default function SignIn() {
  const { signIn, user } = useAuth();
  const fonts = useFonts();
  const scrollRef = useRef<ScrollViewInstance>(null);

  // Once signed in (or if already signed in), the guarded (app) group is
  // unlocked: go to the dashboard and drop this screen from history.
  useEffect(() => {
    if (user) router.replace('/dashboard');
  }, [user]);

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');

  const [emailError, setEmailError] = useState('');
  const [tokenError, setTokenError] = useState('');
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState('');

  const normalizedEmail = email.trim().toLowerCase();
  const notVerified = apiError.toLowerCase().includes('not been verified');
  const noAccount = apiError.toLowerCase().includes('no account');

  const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const goToVerify = () =>
    router.push({ pathname: '/verify-registration', params: { email: normalizedEmail } });

  async function handleResendVerification() {
    setResendError('');
    setResendSuccess(false);

    if (!normalizedEmail) {
      setResendError('Please enter your email address.');
      return;
    }

    setResendLoading(true);
    try {
      await api.resendVerification({ email: normalizedEmail });
      setResendSuccess(true);
    } catch (err) {
      setResendError(errorMessage(err, 'Unable to resend the verification email. Please try again.'));
    } finally {
      setResendLoading(false);
    }
  }

  async function handleEmailSubmit() {
    setEmailError('');
    setApiError('');

    if (!normalizedEmail) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!EMAIL_RE.test(normalizedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await api.requestLoginToken({ email: normalizedEmail });
      setStep(2);
    } catch (err) {
      setApiError(errorMessage(err, 'Unable to send your sign-in code. Please try again.'));
    } finally {
      // Step 2 and the error message both start at the top of the screen.
      scrollToTop();
      setLoading(false);
    }
  }

  async function handleTokenSubmit() {
    setTokenError('');
    setApiError('');

    // Remove accidental spaces and upper-case, as on the web.
    const cleanedToken = token.trim().replace(/\s/g, '').toUpperCase();

    if (!cleanedToken) {
      setTokenError('Please enter the 6-character sign-in code.');
      return;
    }
    if (!CODE_RE.test(cleanedToken)) {
      setTokenError('The sign-in code must be exactly 6 characters.');
      return;
    }

    setLoading(true);
    try {
      // On success the effect above moves on to the dashboard.
      await signIn(normalizedEmail, cleanedToken);
    } catch (err) {
      setApiError(errorMessage(err, 'Unable to sign you in. Please check your code and try again.'));
      scrollToTop();
    } finally {
      setLoading(false);
    }
  }

  function startAgain() {
    setStep(1);
    setToken('');
    setApiError('');
    setTokenError('');
    scrollToTop();
  }

  const resendFeedback = (successText: string) => (
    <>
      {resendSuccess ? <Alert kind="success">{successText}</Alert> : null}
      {resendError ? <Alert kind="error">{resendError}</Alert> : null}
    </>
  );

  return (
    <Screen scrollRef={scrollRef}>
      <Stack.Screen options={{ title: 'Sign In' }} />

      <Card>
        {step === 1 ? (
          <>
            <Heading>Enter Your Email</Heading>
            <Gap />
            <Body>We will send you a 6-character sign-in code by email. No password is needed.</Body>
            <Gap />

            {apiError && !notVerified ? (
              <Alert kind="error">
                <AlertText kind="error">{apiError}</AlertText>
                {noAccount ? (
                  <Button
                    variant="ghost"
                    label="Register here"
                    onPress={() => router.push('/register')}
                    disabled={loading}
                  />
                ) : null}
              </Alert>
            ) : null}

            {notVerified ? (
              <Card compact>
                <Heading level={3}>Email not verified?</Heading>
                <Gap size="sm" />
                <Body tone="muted">
                  Your account has not been verified yet. If you already have the 6-character code from
                  your email, enter it now. If not, we can send you a new one.
                </Body>
                <Gap size="sm" />
                {resendFeedback(
                  'A new verification code has been sent. Please check your inbox, then enter it below.'
                )}
                <Button label="Enter Verification Code" onPress={goToVerify} disabled={loading} />
                <Gap size="sm" />
                <Button
                  variant="secondary"
                  label="Resend Verification Code"
                  loadingLabel="Sending…"
                  loading={resendLoading}
                  disabled={loading}
                  onPress={handleResendVerification}
                />
              </Card>
            ) : null}

            <FormField label="Email Address" required error={emailError}>
              <TextField
                accessibilityLabel="Email Address"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (emailError) setEmailError('');
                  if (apiError) setApiError('');
                }}
                hasError={!!emailError}
                editable={!loading}
                keyboardType="email-address"
                inputMode="email"
                autoComplete="email"
                textContentType="emailAddress"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="send"
                onSubmitEditing={handleEmailSubmit}
              />
            </FormField>

            <Button
              label="Send My Sign-In Code"
              loadingLabel="Sending…"
              loading={loading}
              onPress={handleEmailSubmit}
            />

            <Gap />
            <Body tone="muted" center>
              Not registered yet?
            </Body>
            <Button
              variant="ghost"
              label="Register here"
              onPress={() => router.push('/register')}
              disabled={loading}
            />
          </>
        ) : (
          <>
            <Heading>Enter Your Sign-In Code</Heading>
            <Gap />

            <Alert kind="info">
              <AlertText kind="info">We sent a 6-character code to:</AlertText>
              <AlertText kind="info" bold>
                {normalizedEmail}
              </AlertText>
              <AlertText kind="info">Please check your email.</AlertText>
            </Alert>

            {apiError ? <Alert kind="error">{apiError}</Alert> : null}

            <FormField
              label="6-Character Sign-In Code"
              hint="Enter the code exactly as shown in the email."
              error={tokenError}>
              <TextField
                accessibilityLabel="6-Character Sign-In Code"
                value={token}
                onChangeText={(value) => {
                  // Only letters and numbers, upper-cased immediately.
                  setToken(
                    value
                      .replace(/[^a-zA-Z0-9]/g, '')
                      .slice(0, 6)
                      .toUpperCase()
                  );
                  if (tokenError) setTokenError('');
                  if (apiError) setApiError('');
                }}
                hasError={!!tokenError}
                editable={!loading}
                maxLength={6}
                autoFocus
                autoCapitalize="characters"
                autoCorrect={false}
                spellCheck={false}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                returnKeyType="go"
                onSubmitEditing={handleTokenSubmit}
                style={{
                  fontSize: Math.max(28, fonts.xl),
                  fontWeight: '700',
                  letterSpacing: 7,
                  textAlign: 'center',
                }}
              />
            </FormField>

            <Button label="Sign In" loadingLabel="Signing in…" loading={loading} onPress={handleTokenSubmit} />

            <Divider />

            <Body tone="muted" center>
              Did not receive the email?
            </Body>
            <Button variant="ghost" label="Try again" onPress={startAgain} disabled={loading} />

            <Gap />
            <Card compact style={{ marginBottom: 0 }}>
              <Heading level={3}>Just registered?</Heading>
              <Gap size="sm" />
              <Body tone="muted">
                If you have only just created your account, you need to verify your email first, using
                the code from your registration email.
              </Body>
              <Gap size="sm" />
              {resendFeedback('A new verification code has been sent. Please check your inbox.')}
              <Button variant="secondary" label="Verify My Email" onPress={goToVerify} disabled={loading} />
              <Gap size="sm" />
              <Button
                variant="ghost"
                label="Resend Verification Code"
                loadingLabel="Sending…"
                loading={resendLoading}
                disabled={loading}
                onPress={handleResendVerification}
              />
            </Card>
          </>
        )}
      </Card>
    </Screen>
  );
}
