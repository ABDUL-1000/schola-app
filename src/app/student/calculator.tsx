import { router } from 'expo-router'
import { PageHeader, Screen } from '@/core/ui'
import { ScientificCalculator } from '@/features/calculator/calculator'

import { tr } from '@/core/i18n'

/** A scientific calculator that works with no internet. */
export default function CalculatorScreen() {
  return (
    <Screen>
      <PageHeader title={tr('Calculator')} subtitle={tr('Scientific · works offline')} onBack={() => router.back()} />
      <ScientificCalculator showHistory />
    </Screen>
  )
}
