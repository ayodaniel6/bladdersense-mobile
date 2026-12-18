import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, type ScrollViewInstance, type TextInputInstance } from 'react-native';

import {
  Alert,
  Body,
  Button,
  Card,
  CodeField,
  FormField,
  Gap,
  Heading,
  Screen,
  TextField,
} from '@/components/ui';
import { api } from '@/lib/api';
import { colors } from '@/theme/tokens';

/*
 * Native port of the web's pages/VerifyRegistration.jsx.
 *
 * Reached from Register ("Enter Verification Code") or Sign In ("Verify My
 * Email") with ?email=, or from a link carrying ?email=&token= — in which
 * case the code is verified automatically, as on the web.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^[A-Z0-9]{6}$/;

type Status = 'form' | 'loading' | 'success';

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

const Emoji = ({ children }: { children: string }) => (
  <Text accessible={false} style={{ fontSize: 64, lineHeight: 80, textAlign: 'center', marginBottom: 16 }}>
    {children}
  </Text>
);

export default function VerifyRegistration() {
  const params = useLocalSearchParams<{ email?: string; token?: string }>();
  const emailFromLink = params.email ?? '';
  const tokenFromLink = params.token ?? '';

  const scrollRef = useRef<ScrollViewInstance>(null);
  const codeRef = useRef<TextInputInstance>(null);

  // A link with a code but no email can't be auto-verified: ask for both.
  const linkMissingEmail = !!tokenFromLink && !emailFromLink;
  const [status, setStatus] = useState<Status>(tokenFromLink && !linkMissingEmail ? 'loading' : 'form');
  const [message, setMessage] = useState(
    linkMissingEmail
      ? 'This verification link is missing your email address. Please enter your email and code below.'
      : ''
  );

  const [email, setEmail] = useState(emailFromLink);
  const [token, setToken] = useState('');
  const [emailError, setEmailError] = useState('');
  const [tokenError, setTokenError] = useState('');
  const [loading, setLoading] = useState(false);

  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState('');

  const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  // A code that arrived in the link is verified automatically.
  useEffect(() => {
    if (!tokenFromLink || !emailFromLink) return;

    let active = true;
    api
      .verifyRegistration({
        email: emailFromLink.trim().toLowerCase(),
        token: tokenFromLink.trim().toUpperCase(),
      })
      .then(() => active && setStatus('success'))
      .catch((err) => {
        if (!active) return;
        setStatus('form');
        setMessage(
          errorMessage(
            err,
            'This verification code is incorrect or has expired. Please enter it again below or request a new one.'
          )
        );
      });
    return () => {
      active = false;
    };
  }, [emailFromLink, tokenFromLink]);

  async function handleVerify() {
    setEmailError('');
    setTokenError('');
    setMessage('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!EMAIL_RE.test(normalizedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    // Remove accidental spaces and upper-case, to match the emailed code.
    const cleanedToken = token.trim().replace(/\s/g, '').toUpperCase();
    if (!cleanedToken) {
      setTokenError('Please enter the 6-character verification code.');
      return;
    }
    if (!CODE_RE.test(cleanedToken)) {
      setTokenError('The verification code must be exactly 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await api.verifyRegistration({ email: normalizedEmail, token: cleanedToken });
      setStatus('success');
    } catch (err) {
      setMessage(
        errorMessage(err, 'This verification code is incorrect or has expired. Please try again or request a new one.')
      );
    } finally {
      // The success screen and the error message both start at the top.
      scrollToTop();
      setLoading(false);
    }
  }

  async function handleResend() {
    setResendError('');
    setResendSuccess(false);
    setMessage('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setResendError('Please enter your email address first.');
      return;
    }
    if (!EMAIL_RE.test(normalizedEmail)) {
      setResendError('Please enter a valid email address.');
      return;
    }

    setResendLoading(true);
    try {
      await api.resendVerification({ email: normalizedEmail });
      setResendSuccess(true);
    } catch (err) {
      setResendError(errorMessage(err, 'Unable to send a new verification code. Please try again.'));
    } finally {
      setResendLoading(false);
    }
  }

  const goToSignIn = () => router.dismissTo('/signin');

  return (
    <Screen scrollRef={scrollRef}>
      <Stack.Screen options={{ title: 'Verify Your Email' }} />

      <Card>
        {status === 'loading' ? (
          <>
            <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Verifying your email" />
            <Gap />
            <Body center tone="muted">
              Verifying your email…
            </Body>
          </>
        ) : null}

        {status === 'success' ? (
          <>
            <Emoji>✅</Emoji>
            <Heading center>Email Verified!</Heading>
            <Gap />
            <Body center>
              Your email address has been verified successfully. You can now sign in to your BladderSense account.
            </Body>
            <Gap />
            <Button label="Go to Sign In" onPress={goToSignIn} />
          </>
        ) : null}

        {status === 'form' ? (
          <>
            <Emoji>📧</Emoji>
            <Heading center>Enter Your Verification Code</Heading>
            <Gap />
            <Body center>
              We emailed a 6-character verification code to your inbox. Enter it below to finish creating your
              account.
            </Body>
            <Gap />

            {message ? <Alert kind="error">{message}</Alert> : null}

            <FormField label="Email Address" required error={emailError}>
              <TextField
                accessibilityLabel="Email Address"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (emailError) setEmailError('');
                  if (message) setMessage('');
                }}
                hasError={!!emailError}
                editable={!loading}
                // Start typing in whichever box is still empty.
                autoFocus={!emailFromLink}
                keyboardType="email-address"
                inputMode="email"
                autoComplete="email"
                textContentType="emailAddress"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => codeRef.current?.focus()}
              />
            </FormField>

            <FormField
              label="6-Character Verification Code"
              hint="Enter the code exactly as shown in the email."
              error={tokenError}>
              <CodeField
                ref={codeRef}
                accessibilityLabel="6-Character Verification Code"
                value={token}
                onChangeCode={(code) => {
                  setToken(code);
                  if (tokenError) setTokenError('');
                  if (message) setMessage('');
                }}
                hasError={!!tokenError}
                editable={!loading}
                autoFocus={!!emailFromLink}
                returnKeyType="go"
                onSubmitEditing={handleVerify}
              />
            </FormField>

            <Button label="Verify My Email" loadingLabel="Verifying…" loading={loading} onPress={handleVerify} />

            <Gap />
            <Card compact style={{ marginBottom: 0 }}>
              <Heading level={3}>Did not receive the code?</Heading>
              <Gap size="sm" />
              <Body tone="muted">
                Check your spam folder, or send yourself a new code. Codes expire after 15 minutes.
              </Body>
              <Gap size="sm" />
              {resendSuccess ? (
                <Alert kind="success">A new verification code has been sent. Please check your inbox.</Alert>
              ) : null}
              {resendError ? <Alert kind="error">{resendError}</Alert> : null}
              <Button
                variant="secondary"
                label="Resend Verification Code"
                loadingLabel="Sending…"
                loading={resendLoading}
                disabled={loading}
                onPress={handleResend}
              />
            </Card>

            <Gap />
            <Button variant="ghost" label="Go to Sign In" onPress={goToSignIn} disabled={loading} />
          </>
        ) : null}
      </Card>
    </Screen>
  );
}
