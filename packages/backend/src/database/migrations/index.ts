import foundation from '~backend/database/migrations/0001_foundation.js'
import identity from '~backend/database/migrations/0002_identity.js'
import staff from '~backend/database/migrations/0003_staff.js'
import storage from '~backend/database/migrations/0004_storage.js'
import qualifications from '~backend/database/migrations/0005_qualifications.js'
import preparation from '~backend/database/migrations/0006_preparation.js'
import learning from '~backend/database/migrations/0007_learning.js'
import notifications from '~backend/database/migrations/0008_notifications.js'
import gamification from '~backend/database/migrations/0009_gamification.js'
import sources from '~backend/database/migrations/0010_sources.js'
import learningContent from '~backend/database/migrations/0011_learning_content.js'
import writtenStudy from '~backend/database/migrations/0012_written_study.js'
import oralStudy from '~backend/database/migrations/0013_oral_study.js'
import mockExams from '~backend/database/migrations/0014_mock_exams.js'
import submissions from '~backend/database/migrations/0015_submissions.js'
import editorialWork from '~backend/database/migrations/0016_editorial_work.js'
import materialUpdates from '~backend/database/migrations/0017_material_updates.js'
import polishSearch from '~backend/database/migrations/0018_polish_search.js'
import search from '~backend/database/migrations/0019_search.js'

export const migrations = {
  '0001_foundation': foundation,
  '0002_identity': identity,
  '0003_staff': staff,
  '0004_storage': storage,
  '0005_qualifications': qualifications,
  '0006_preparation': preparation,
  '0007_learning': learning,
  '0008_notifications': notifications,
  '0009_gamification': gamification,
  '0010_sources': sources,
  '0011_learning_content': learningContent,
  '0012_written_study': writtenStudy,
  '0013_oral_study': oralStudy,
  '0014_mock_exams': mockExams,
  '0015_submissions': submissions,
  '0016_editorial_work': editorialWork,
  '0017_material_updates': materialUpdates,
  '0018_polish_search': polishSearch,
  '0019_search': search,
}
