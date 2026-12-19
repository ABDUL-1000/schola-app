import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/core/auth'
import { errorText } from '@/core/api'
import { Button, Card, Field, Notice, PasswordField, Screen, Txt, useColors } from '@/core/ui'
import { fonts, radius, size, space } from '@/core/theme'
import type { Role } from '@/portal'
import { Logo } from '@/features/logo'

import { tr } from '@/core/i18n'
const CHOICES: { role: Role; label: string; icon: keyof typeof Ionicons.glyphMap; hint: string }[] = [
  { role: 'GUARDIAN', label: "I'm a parent", icon: 'people-outline', hint: 'Sign in with the email you use on Schola' },
  { role: 'STUDENT', label: "I'm a student", icon: 'school-outline', hint: 'Sign in with your email or registration number' },
]

export default function SignIn() {
  const { signIn } = useAuth()
  const c = useColors()
  const [role, setRole] = useState<Role>('GUARDIAN')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Two schools use this number (and the password matched both): the student picks theirs.
  const [schools, setSchools] = useState<Array<{ id: string; name: string }> | null>(null)
  const student = role === 'STUDENT'
  const choice = CHOICES.find((x) => x.role === role)!

  const submit = async (schoolId?: string) => {
    if (!identifier.trim() || !password) {
      setError(student ? 'Enter your email or registration number, and your password.' : 'Enter your email and password.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await signIn(role, identifier, password, schoolId)
    } catch (e) {
      const pick = (e as { response?: { data?: { data?: { chooseSchool?: boolean; schools?: Array<{ id: string; name: string }> } } } }).response?.data?.data
      if (pick?.chooseSchool && pick.schools?.length) {
        setSchools(pick.schools)
        setError('More than one school uses this number. Choose your school.')
        return
      }
      // The server's own reason, e.g. "Invalid login credentials".
      setError(errorText(e, 'Could not sign in'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']}>
        <View style={{ alignItems: 'center', gap: space(2), marginTop: space(14), marginBottom: space(6) }}>
          <Logo height={52} />
          <Txt variant="title" style={{ marginTop: space(2) }}>
            {tr('Welcome to Schola')}
          </Txt>
          <Txt tone="muted">{choice.hint}</Txt>
        </View>

        {/* Parent or student */}
        <View style={{ flexDirection: 'row', gap: space(2), marginBottom: space(1) }}>
          {CHOICES.map((x) => {
            const on = x.role === role
            return (
              <Pressable
                key={x.role}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  setRole(x.role)
                  setError(null)
                }}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: space(1),
                  paddingVertical: space(3),
                  borderRadius: radius.md,
                  borderWidth: 1.5,
                  borderColor: on ? c.primary : c.border,
                  backgroundColor: on ? c.primarySoft : c.card,
                }}
              >
                <Ionicons name={x.icon} size={22} color={on ? c.primary : c.muted} />
                <Txt weight={on ? 'semibold' : 'medium'} tone={on ? 'primary' : 'muted'} style={{ fontSize: size.subtitle, fontFamily: on ? fonts.semibold : fonts.medium }}>
                  {x.label}
                </Txt>
              </Pressable>
            )
          })}
        </View>

        <Card style={{ gap: space(4) }}>
          <Field
            label={student ? tr('Email or registration number') : tr('Email')}
            value={identifier}
            onChangeText={(v) => {
              setIdentifier(v)
              setSchools(null)
            }}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={student ? 'username' : 'email'}
            keyboardType={student ? 'default' : 'email-address'}
            textContentType={student ? 'username' : 'emailAddress'}
            placeholder={student ? tr('e.g. SCH/2026/001') : tr('you@example.com')}
          />
          <PasswordField label={tr('Password')} value={password} onChangeText={setPassword} autoComplete="password" textContentType="password" placeholder="••••••••" onSubmitEditing={() => void submit()} />
          {error ? <Notice tone="danger" text={error} /> : null}
          {student && schools
            ? schools.map((s) => <Button key={s.id} title={s.name} variant="outline" icon={<Ionicons name="school-outline" size={18} color={c.text} />} onPress={() => void submit(s.id)} loading={busy} />)
            : null}
          <Button title={tr('Sign in')} onPress={() => void submit()} loading={busy} />
        </Card>
        <Txt variant="small" tone="muted" style={{ textAlign: 'center', marginTop: space(4) }}>
          {student ? 'Forgot your password? Ask your school to reset it.' : "Don't have an account or forgot your password? Use the Schola parent website for now."}
        </Txt>
      </Screen>
    </KeyboardAvoidingView>
  )
}
