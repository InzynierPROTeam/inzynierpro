import { CurrentGuidelinesSection } from './components/CurrentGuidelinesSection'
import { GuidelinesComparisonSection } from './components/GuidelinesComparisonSection'
import { GuidelinesHistorySection } from './components/GuidelinesHistorySection'

export const GuidelinesPage = () => (
  <>
    <CurrentGuidelinesSection />
    <GuidelinesHistorySection />
    <GuidelinesComparisonSection />
  </>
)
