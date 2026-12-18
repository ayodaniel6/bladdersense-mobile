import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, type ScrollViewInstance, type TextInputInstance } from 'react-native';

import { Alert, AlertText, Body, Button, Card, FormField, Gap, Heading, Screen, TextField } from '@/components/ui';
import { api } from '@/lib/api';

/*
 * Native port of the web's pages/Register.jsx.
 *
 * Form → "Check Your Email" confirmation → Verify screen with the email
 * pre-filled. No password: the backend emails a 6-character code.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = 'firstName' | 'lastName' | 'preferredName' | 'email';
type Form = Record<Field, string>;

function validate(form: Form) {
  const e: Partial<Record<Field, string>> = {};
  if (!form.firstName.trim()) e.firstName = 'Please enter your first name.';
  if (!form.lastName.trim()) e.lastName = 'Please enter your last name.';
  if (!form.email.trim()) e.email = 'Please enter your email address.';
  else if (!EMAIL_RE.test(form.email.trim())) e.email = 'Please enter a valid email address.';
  return e;
}

export default function Register() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const lastNameRef = useRef<TextInputInstance>(null);
  const preferredRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);

  const [form, setForm] = useState<Form>({ firstName: '', lastName: '', preferredName: '', email: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');

  const normalizedEmail = form.email.trim().toLowerCase();
  const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const set = (field: Field) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: '' }));
    if (apiError) setApiError('');
  };

  async function handleSubmit() {
    setApiError('');

    const errs = validate(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      scrollToTop();
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await api.register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        preferredName: form.preferredName.trim(),
        email: normalizedEmail,
      });
      setSubmitted(true);
    } catch (err) {
      setApiError(err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.');
    } finally {
      // The success screen and the error message both start at the top.
      scrollToTop();
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <Screen scrollRef={scrollRef}>
        <Stack.Screen options={{ title: 'Check Your Email' }} />
        <Card>
          <Text style={{ fontSize: 64, lineHeight: 80, textAlign: 'center' }} accessible={false}>
            ✉️
          </Text>
          <Gap size="sm" />
          <Heading center>Check Your Email</Heading>
          <Gap />
          <Body center>We have emailed a 6-character verification code to:</Body>
          <Body center bold style={{ marginVertical: 6 }}>
            {normalizedEmail}
          </Body>
          <Gap size="sm" />
          <Body center>
            Open the email, then enter the code on the next screen to finish creating your account.
          </Body>
          <Gap />
          <Alert kind="info">
            <AlertText kind="info">
              The code expires in <Text style={{ fontWeight: '800' }}>15 minutes</Text>.
            </AlertText>
          </Alert>
          <Button
            label="Enter Verification Code"
            onPress={() =>
              router.push({ pathname: '/verify-registration', params: { email: normalizedEmail } })
            }
          />
          <Gap />
          <Button variant="ghost" label="Go to Sign In" onPress={() => router.dismissTo('/signin')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scrollRef={scrollRef}>
      <Stack.Screen options={{ title: 'Register' }} />
      <Card>
        <Heading>Create Your Account</Heading>
        <Gap size="sm" />
        <Body>There is no password to remember. We will email you a short code to confirm it is you.</Body>
        <Gap size="sm" />
        <Body size="sm" tone="muted">
          Boxes marked * must be filled in.
        </Body>
        <Gap />

        {apiError ? <Alert kind="error">{apiError}</Alert> : null}

        <FormField label="First Name" required error={errors.firstName}>
          <TextField
            accessibilityLabel="First Name"
            value={form.firstName}
            onChangeText={set('firstName')}
            hasError={!!errors.firstName}
            editable={!loading}
            autoComplete="given-name"
            textContentType="givenName"
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => lastNameRef.current?.focus()}
          />
        </FormField>

        <FormField label="Last Name" required error={errors.lastName}>
          <TextField
            ref={lastNameRef}
            accessibilityLabel="Last Name"
            value={form.lastName}
            onChangeText={set('lastName')}
            hasError={!!errors.lastName}
            editable={!loading}
            autoComplete="family-name"
            textContentType="familyName"
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => preferredRef.current?.focus()}
          />
        </FormField>

        <FormField
          label="Preferred Name"
          hint="Optional — the name you like to be called (e.g. Johnny)"
          error={errors.preferredName}>
          <TextField
            ref={preferredRef}
            accessibilityLabel="Preferred Name"
            value={form.preferredName}
            onChangeText={set('preferredName')}
            editable={!loading}
            autoComplete="nickname"
            textContentType="nickname"
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
        </FormField>

        <FormField label="Email Address" required error={errors.email}>
          <TextField
            ref={emailRef}
            accessibilityLabel="Email Address"
            value={form.email}
            onChangeText={set('email')}
            hasError={!!errors.email}
            editable={!loading}
            keyboardType="email-address"
            inputMode="email"
            autoComplete="email"
            textContentType="emailAddress"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />
        </FormField>

        <Button label="Register" loadingLabel="Registering…" loading={loading} onPress={handleSubmit} />

        <Gap />
        <Body tone="muted" center>
          Already have an account?
        </Body>
        <Button variant="ghost" label="Sign In" onPress={() => router.dismissTo('/signin')} />
      </Card>
    </Screen>
  );
}
