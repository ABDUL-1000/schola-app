import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { errorText } from '@/core/api'
import { confirm } from '@/core/confirm'
import { BackButton, Bubble, KidButton, KidText, Raised } from '@/kids/ui'
import { Mascot } from '@/kids/mascots'
import { AVATARS, KidAvatar } from '@/kids/people'
import { addLearner, removeLearner, updateLearner, useLearners, useRefreshLearn } from '@/kids/api'
import type { Learner, LearnerSuggestion } from '@/kids/api'
import { setLearner } from '@/kids/learner'
import { kidColors, kidFonts, kidRadius, kidShadow } from '@/kids/theme'

import { tr } from '@/core/i18n'
/**
 * "Who's learning?" Reached from the parent's home, so no grown-up check here.
 * Each child has their own progress, stars and stickers. School children linked to
 * the parent can be added with one tap.
 */
export default function ChildPicker() {
  const { width, height } = useWindowDimensions()
  const list = useLearners()
  const refresh = useRefreshLearn()
  const [form, setForm] = useState<{ edit?: Learner; from?: LearnerSuggestion } | null>(null)
  const learners = list.data?.learners ?? []
  const suggestions = list.data?.suggestions ?? []
  const card = width >= 700 ? 200 : Math.min(160, (width - 72) / 2)

  const play = (l: Learner) => {
    setLearner(l)
    router.push('/kids/play')
  }

  return (
    <View style={{ flex: 1, backgroundColor: kidColors.paper }}>
      <Svg width={width} height={Math.min(height, 360)} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={kidColors.sky} />
            <Stop offset="1" stopColor={kidColors.paper} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={360} fill="url(#sky)" />
      </Svg>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 22, paddingBottom: 48 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <BackButton onPress={() => router.back()} />
            <KidText size="title" weight="bold">
              {tr('Who\'s learning?')}
            </KidText>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Mascot name="tobi" size={110} />
            <View style={{ flex: 1 }}>
              <Bubble text={learners.length ? tr('Tap your picture to start!') : tr('Hello! Add your child and let\'s start learning.')} />
            </View>
          </View>

          {list.isLoading ? (
            <ActivityIndicator size="large" color={kidColors.oceanDepth} />
          ) : list.error ? (
            <View style={{ gap: 12, alignItems: 'center' }}>
              <KidText center color={kidColors.coralDepth}>
                {errorText(list.error, 'Could not load your children')}
              </KidText>
              <KidButton title={tr('Try again')} icon="refresh" color="ocean" onPress={() => void list.refetch()} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, justifyContent: 'center' }}>
              {learners.map((l) => (
                <View key={l.id} style={{ width: card }}>
                  <Raised color="sun" onPress={() => play(l)} label={tr('Play as {{name}}', { name: l.name })} faceStyle={{ padding: 16, gap: 10, backgroundColor: kidColors.white }}>
                    <KidAvatar avatar={l.avatar} name={l.name} size={card * 0.55} />
                    <KidText size="subtitle" weight="bold" center>
                      {l.name}
                    </KidText>
                  </Raised>
                  <Pressable onPress={() => setForm({ edit: l })} accessibilityRole="button" accessibilityLabel={tr('Edit {{name}}', { name: l.name })} hitSlop={8} style={[{ position: 'absolute', top: -8, right: -8, width: 40, height: 40, borderRadius: 20, backgroundColor: kidColors.white, alignItems: 'center', justifyContent: 'center' }, kidShadow]}>
                    <Ionicons name="pencil" size={18} color={kidColors.ink} />
                  </Pressable>
                </View>
              ))}
              {learners.length < 10 ? (
                <View style={{ width: card }}>
                  <Raised color="leaf" onPress={() => setForm({})} label={tr('Add a child')} faceStyle={{ padding: 16, gap: 10, minHeight: card * 0.55 + 70 }}>
                    <Ionicons name="add-circle" size={card * 0.4} color={kidColors.white} />
                    <KidText size="subtitle" weight="bold" color={kidColors.white} center>
                      {tr('Add a child')}
                    </KidText>
                  </Raised>
                </View>
              ) : null}
            </View>
          )}

          {suggestions.length ? (
            <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.lg, padding: 18, gap: 12 }, kidShadow]}>
              <KidText weight="bold">{tr('Your children at school')}</KidText>
              {suggestions.map((s) => (
                <View key={s.studentId} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <KidAvatar avatar="ocean" name={s.name} size={44} />
                  <View style={{ flex: 1 }}>
                    <KidText weight="semibold">{s.name}</KidText>
                    {s.className ? (
                      <KidText size="small" color={kidColors.inkSoft}>
                        {s.className}
                      </KidText>
                    ) : null}
                  </View>
                  <Raised color="leaf" onPress={() => setForm({ from: s })} label={tr('Add {{name}}', { name: s.name })} faceStyle={{ paddingHorizontal: 18, height: 44 }}>
                    <KidText weight="bold" color={kidColors.white}>
                      {tr('Add')}
                    </KidText>
                  </Raised>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>

      {form ? (
        <ChildForm
          edit={form.edit}
          from={form.from}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null)
            void refresh()
          }}
        />
      ) : null}
    </View>
  )
}

/** Add or edit a child: name, picture, and year of birth (optional, helps suggest lessons). */
function ChildForm({ edit, from, onClose, onSaved }: { edit?: Learner; from?: LearnerSuggestion; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(edit?.name ?? from?.name.split(' ')[0] ?? '')
  const [avatar, setAvatar] = useState<string>(edit?.avatar ?? 'tobi')
  const [year, setYear] = useState(edit?.birthYear ? String(edit.birthYear) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const body = { name: name.trim(), avatar, birthYear: year ? Number(year) : null }
      if (edit) await updateLearner(edit.id, body)
      else await addLearner({ ...body, studentId: from?.studentId ?? null })
      onSaved()
    } catch (e) {
      setError(errorText(e, 'Could not save'))
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    if (!edit) return
    if (!(await confirm(tr('Remove {{name}}?', { name: edit.name }), tr('This can’t be undone.'), tr('Remove')))) return
    setBusy(true)
    try {
      await removeLearner(edit.id)
      onSaved()
    } catch (e) {
      setError(errorText(e, 'Could not remove'))
      setBusy(false)
    }
  }

  const input = { fontFamily: kidFonts.semibold, fontSize: 20, color: kidColors.ink, backgroundColor: '#F4F2FA', borderRadius: 16, paddingHorizontal: 16, height: 56 }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <KeyboardAvoidingView behavior="padding" automaticOffset style={{ flex: 1, backgroundColor: 'rgba(43,35,80,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={[{ backgroundColor: kidColors.white, borderRadius: kidRadius.lg, padding: 22, gap: 14, width: 360, maxWidth: '100%' }, kidShadow]}>
            <KidText size="subtitle" weight="bold">
              {edit ? `Edit ${edit.name}` : 'Add a child'}
            </KidText>
            <View style={{ gap: 6 }}>
              <KidText size="small" color={kidColors.inkSoft}>
                {tr('Name the child is called')}
              </KidText>
              <TextInput value={name} onChangeText={setName} placeholder={tr('e.g. Tolu')} maxLength={40} style={input} placeholderTextColor={kidColors.inkSoft} />
            </View>
            <View style={{ gap: 6 }}>
              <KidText size="small" color={kidColors.inkSoft}>
                {tr('Picture')}
              </KidText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {AVATARS.map((a) => (
                  <Pressable key={a} onPress={() => setAvatar(a)} accessibilityRole="button" accessibilityState={{ selected: avatar === a }} accessibilityLabel={a} style={{ borderRadius: 40, borderWidth: 4, borderColor: avatar === a ? kidColors.oceanDepth : 'transparent', padding: 2 }}>
                    <KidAvatar avatar={a} name={name || '?'} size={54} />
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <KidText size="small" color={kidColors.inkSoft}>
                {tr('Year of birth (optional)')}
              </KidText>
              <TextInput value={year} onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))} placeholder="e.g. 2021" keyboardType="number-pad" style={input} placeholderTextColor={kidColors.inkSoft} />
            </View>
            {error ? <KidText size="small" color={kidColors.coralDepth}>{error}</KidText> : null}
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', alignItems: 'center' }}>
              <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8} style={{ padding: 10 }}>
                <KidText color={kidColors.inkSoft}>{tr('Cancel')}</KidText>
              </Pressable>
              <Raised color="leaf" onPress={busy || !name.trim() ? undefined : () => void save()} label={tr('Save')} faceStyle={{ paddingHorizontal: 24, height: 52, opacity: busy || !name.trim() ? 0.6 : 1 }}>
                {busy ? <ActivityIndicator color={kidColors.white} /> : <KidText weight="bold" color={kidColors.white}>{tr('Save')}</KidText>}
              </Raised>
            </View>
            {edit ? (
              confirmRemove ? (
                <View style={{ backgroundColor: '#FFF0F0', borderRadius: 16, padding: 14, gap: 10 }}>
                  <KidText size="small">{tr('Remove {{name}}? Their stars and progress will be deleted.', { name: edit.name })}</KidText>
                  <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
                    <Pressable onPress={() => setConfirmRemove(false)} accessibilityRole="button" style={{ padding: 8 }}>
                      <KidText size="small">{tr('Keep')}</KidText>
                    </Pressable>
                    <Raised color="coral" onPress={busy ? undefined : () => void remove()} label={tr('Remove')} faceStyle={{ paddingHorizontal: 16, height: 40 }}>
                      <KidText size="small" weight="bold" color={kidColors.white}>
                        {tr('Remove')}
                      </KidText>
                    </Raised>
                  </View>
                </View>
              ) : (
                <Pressable onPress={() => setConfirmRemove(true)} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
                  <KidText size="small" color={kidColors.coralDepth}>
                    {tr('Remove this child')}
                  </KidText>
                </Pressable>
              )
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  )
}
