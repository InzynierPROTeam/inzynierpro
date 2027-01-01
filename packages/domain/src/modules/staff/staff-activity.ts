import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const StaffActivityId = Uuid.pipe(Schema.brand('StaffActivityId'))

export type StaffActivityId = typeof StaffActivityId.Type

export const addTeamMemberOperation = 'add_team_member'
export const changeTeamMemberAccessOperation = 'change_team_member_access'
export const removeTeamMemberOperation = 'remove_team_member'
export const bootstrapStaffOperation = 'bootstrap_staff'

export const teamOperations = [
  addTeamMemberOperation,
  changeTeamMemberAccessOperation,
  removeTeamMemberOperation,
  bootstrapStaffOperation,
] as const

export const assignWorkOperation = 'assign_work'
export const prioritizeWorkOperation = 'prioritize_work'
export const noteWorkOperation = 'note_work'
export const changeWorkStatusOperation = 'change_work_status'
export const createTaskOperation = 'create_task'
export const mergeWorkOperation = 'merge_work'
export const moveSourceOperation = 'move_source'
export const detachSourceOperation = 'detach_source'
export const assessRecallOperation = 'assess_recall'
export const redactFieldOperation = 'redact_field'
export const restoreFieldOperation = 'restore_field'

export const confirmReferenceCheckOperation = 'confirm_reference_check'

export const decideNoReferenceImpactOperation = 'decide_no_reference_impact'

export const workOperations = [
  assignWorkOperation,
  prioritizeWorkOperation,
  noteWorkOperation,
  changeWorkStatusOperation,
  createTaskOperation,
  mergeWorkOperation,
  moveSourceOperation,
  detachSourceOperation,
  assessRecallOperation,
  redactFieldOperation,
  confirmReferenceCheckOperation,
  decideNoReferenceImpactOperation,
  restoreFieldOperation,
] as const

export const createWrittenQuestionOperation = 'create_written_question'
export const openWrittenDraftOperation = 'open_written_draft'
export const saveWrittenDraftOperation = 'save_written_draft'
export const verifyWrittenDraftOperation = 'verify_written_draft'
export const publishWrittenDraftOperation = 'publish_written_draft'
export const withdrawWrittenRevisionOperation = 'withdraw_written_revision'
export const discardWrittenDraftOperation = 'discard_written_draft'
export const setWrittenQuestionPathsOperation = 'set_written_question_paths'

export const createOralQuestionOperation = 'create_oral_question'
export const openOralDraftOperation = 'open_oral_draft'
export const saveOralDraftOperation = 'save_oral_draft'
export const verifyOralDraftOperation = 'verify_oral_draft'
export const publishOralDraftOperation = 'publish_oral_draft'
export const withdrawOralRevisionOperation = 'withdraw_oral_revision'
export const discardOralDraftOperation = 'discard_oral_draft'
export const releaseWrittenDraftOperation = 'release_written_draft'
export const releaseOralDraftOperation = 'release_oral_draft'
export const setOralQuestionPathsOperation = 'set_oral_question_paths'
export const reorderOralQuestionOperation = 'reorder_oral_question'
export const addOralRegionalLinkOperation = 'add_oral_regional_link'
export const removeOralRegionalLinkOperation = 'remove_oral_regional_link'

export const createKnowledgeCheckOperation = 'create_knowledge_check'
export const openKnowledgeCheckDraftOperation = 'open_knowledge_check_draft'
export const saveKnowledgeCheckDraftOperation = 'save_knowledge_check_draft'
export const publishKnowledgeCheckDraftOperation = 'publish_knowledge_check_draft'
export const reapproveKnowledgeCheckOperation = 'reapprove_knowledge_check'
export const withdrawKnowledgeCheckRevisionOperation = 'withdraw_knowledge_check_revision'
export const discardKnowledgeCheckDraftOperation = 'discard_knowledge_check_draft'

export const questionOperations = [
  createWrittenQuestionOperation,
  openWrittenDraftOperation,
  saveWrittenDraftOperation,
  verifyWrittenDraftOperation,
  publishWrittenDraftOperation,
  withdrawWrittenRevisionOperation,
  discardWrittenDraftOperation,
  releaseWrittenDraftOperation,
  setWrittenQuestionPathsOperation,
  createOralQuestionOperation,
  openOralDraftOperation,
  saveOralDraftOperation,
  verifyOralDraftOperation,
  publishOralDraftOperation,
  withdrawOralRevisionOperation,
  discardOralDraftOperation,
  releaseOralDraftOperation,
  setOralQuestionPathsOperation,
  reorderOralQuestionOperation,
  addOralRegionalLinkOperation,
  removeOralRegionalLinkOperation,
  createKnowledgeCheckOperation,
  openKnowledgeCheckDraftOperation,
  saveKnowledgeCheckDraftOperation,
  publishKnowledgeCheckDraftOperation,
  reapproveKnowledgeCheckOperation,
  withdrawKnowledgeCheckRevisionOperation,
  discardKnowledgeCheckDraftOperation,
] as const

export const createExamSessionOperation = 'create_exam_session'
export const editExamSessionOperation = 'edit_exam_session'
export const deleteExamSessionOperation = 'delete_exam_session'
export const createDistrictChamberOperation = 'create_district_chamber'
export const editDistrictChamberOperation = 'edit_district_chamber'
export const deleteDistrictChamberOperation = 'delete_district_chamber'
export const checkExamSessionOperation = 'check_exam_session'
export const checkDistrictChamberOperation = 'check_district_chamber'

export const createChamberOfficeOperation = 'create_chamber_office'
export const editChamberOfficeOperation = 'edit_chamber_office'
export const deleteChamberOfficeOperation = 'delete_chamber_office'
export const checkChamberOfficeOperation = 'check_chamber_office'
export const createChamberWebsiteOperation = 'create_chamber_website'
export const editChamberWebsiteOperation = 'edit_chamber_website'
export const deleteChamberWebsiteOperation = 'delete_chamber_website'
export const checkChamberWebsiteOperation = 'check_chamber_website'
export const checkChamberContactsOperation = 'check_chamber_contacts'

export const createProcessStageOperation = 'create_process_stage'
export const editProcessStageOperation = 'edit_process_stage'
export const checkProcessStageOperation = 'check_process_stage'
export const saveStageDateOperation = 'save_stage_date'
export const deleteStageDateOperation = 'delete_stage_date'
export const checkStageDateOperation = 'check_stage_date'
export const createChecklistItemOperation = 'create_checklist_item'
export const editChecklistItemOperation = 'edit_checklist_item'
export const checkChecklistItemOperation = 'check_checklist_item'

export const chamberOperations = [
  createProcessStageOperation,
  editProcessStageOperation,
  checkProcessStageOperation,
  saveStageDateOperation,
  deleteStageDateOperation,
  checkStageDateOperation,
  createChecklistItemOperation,
  editChecklistItemOperation,
  checkChecklistItemOperation,

  createChamberOfficeOperation,
  editChamberOfficeOperation,
  deleteChamberOfficeOperation,
  checkChamberOfficeOperation,
  createChamberWebsiteOperation,
  editChamberWebsiteOperation,
  deleteChamberWebsiteOperation,
  checkChamberWebsiteOperation,
  checkChamberContactsOperation,
  createExamSessionOperation,
  editExamSessionOperation,
  deleteExamSessionOperation,
  createDistrictChamberOperation,
  editDistrictChamberOperation,
  deleteDistrictChamberOperation,
  checkExamSessionOperation,
  checkDistrictChamberOperation,
] as const

export const requestContentUploadOperation = 'request_content_upload'
export const confirmContentUploadOperation = 'confirm_content_upload'

export const requestSourcePdfOperation = 'request_source_pdf'
export const confirmSourcePdfOperation = 'confirm_source_pdf'

export const assetOperations = [
  requestSourcePdfOperation,
  confirmSourcePdfOperation,
  requestContentUploadOperation,
  confirmContentUploadOperation,
] as const

export const createDocumentOperation = 'create_document'
export const editDocumentOperation = 'edit_document'
export const documentOperations = [createDocumentOperation, editDocumentOperation] as const

export const startEliBuildOperation = 'start_eli_build'

export const createSyllabusSeriesOperation = 'create_syllabus_series'
export const createSyllabusEditionOperation = 'create_syllabus_edition'
export const saveSyllabusInterpretationOperation = 'save_syllabus_interpretation'
export const readSyllabusEditionOperation = 'read_syllabus_edition'
export const reorderPathDocumentsOperation = 'reorder_path_documents'
export const confirmSyllabusReviewOperation = 'confirm_syllabus_review'

export const syllabusOperations = [
  createSyllabusSeriesOperation,
  createSyllabusEditionOperation,
  saveSyllabusInterpretationOperation,
  readSyllabusEditionOperation,
  reorderPathDocumentsOperation,
  confirmSyllabusReviewOperation,
] as const

export const createEditionOperation = 'create_edition'
export const editEditionOperation = 'edit_edition'
export const discardEditionOperation = 'discard_edition'
export const saveUnitOperation = 'save_unit'
export const removeUnitOperation = 'remove_unit'
export const recordRelocationOperation = 'record_relocation'
export const publishEditionOperation = 'publish_edition'
export const publishReviewedEditionOperation = 'publish_reviewed_edition'
export const setCurrentEditionOperation = 'set_current_edition'
export const changeEditionSharingOperation = 'change_edition_sharing'

export const analyzeEditionImpactOperation = 'analyze_edition_impact'

export const editionOperations = [
  createEditionOperation,
  editEditionOperation,
  discardEditionOperation,
  saveUnitOperation,
  removeUnitOperation,
  recordRelocationOperation,
  publishEditionOperation,
  publishReviewedEditionOperation,
  analyzeEditionImpactOperation,
  setCurrentEditionOperation,
  changeEditionSharingOperation,
] as const

export const createOralCategoryOperation = 'create_oral_category'
export const editOralCategoryOperation = 'edit_oral_category'
export const deleteOralCategoryOperation = 'delete_oral_category'
export const setOralCategoryPathsOperation = 'set_oral_category_paths'
export const reorderPathOralCategoriesOperation = 'reorder_path_oral_categories'
export const editSpecializationOperation = 'edit_specialization'
export const editQualificationKindOperation = 'edit_qualification_kind'
export const editQualificationScopeOperation = 'edit_qualification_scope'
export const createPathOperation = 'create_path'
export const createSpecializationOperation = 'create_specialization'
export const createQualificationKindOperation = 'create_qualification_kind'
export const createQualificationScopeOperation = 'create_qualification_scope'
export const publishExamBlueprintOperation = 'publish_exam_blueprint'
export const publishExamBlueprintVersionOperation = 'publish_exam_blueprint_version'
export const assignExamBlueprintOperation = 'assign_exam_blueprint'
export const setPathPublicationOperation = 'set_path_publication'

export const catalogueOperations = [
  createOralCategoryOperation,
  editOralCategoryOperation,
  deleteOralCategoryOperation,
  setOralCategoryPathsOperation,
  reorderPathOralCategoriesOperation,
  editSpecializationOperation,
  editQualificationKindOperation,
  editQualificationScopeOperation,
  createPathOperation,
  createSpecializationOperation,
  createQualificationKindOperation,
  createQualificationScopeOperation,
  setPathPublicationOperation,
] as const

export const examBlueprintOperations = [
  publishExamBlueprintOperation,
  publishExamBlueprintVersionOperation,
  assignExamBlueprintOperation,
] as const

export const submitCandidatesOperation = 'submit_candidates'

export const candidateOperations = [
  submitCandidatesOperation,
  'add_candidate',
  'decide_candidate',
  'next_candidates',
] as const

export const saveGuidelinesOperation = 'save_editorial_guidelines'

export const guidelinesOperations = [saveGuidelinesOperation] as const

export const proposeWrittenQuestionOperation = 'propose_written_question'
export const proposeOralQuestionOperation = 'propose_oral_question'
export const proposeKnowledgeCheckOperation = 'propose_knowledge_check'
export const proposeQuestionFixOperation = 'propose_question_fix'
export const clearCompatibilityFlagOperation = 'clear_compatibility_flag'

export const proposeChamberUpdateOperation = 'propose_chamber_update'
export const applyChamberUpdateOperation = 'apply_chamber_update'
export const rejectChamberUpdateOperation = 'reject_chamber_update'

export const chamberProposalOperations = [
  proposeChamberUpdateOperation,
  applyChamberUpdateOperation,
  rejectChamberUpdateOperation,
] as const

export const contentProposalOperations = [
  proposeWrittenQuestionOperation,
  proposeOralQuestionOperation,
  proposeKnowledgeCheckOperation,
  proposeQuestionFixOperation,
  clearCompatibilityFlagOperation,
] as const

export const imageRequestOperations = ['request_image', 'decide_image_request'] as const

export const staffOperations = [
  ...imageRequestOperations,
  ...contentProposalOperations,
  startEliBuildOperation,
  ...examBlueprintOperations,
  ...catalogueOperations,
  ...chamberOperations,
  ...chamberProposalOperations,
  ...syllabusOperations,
  ...editionOperations,
  ...documentOperations,
  ...teamOperations,
  ...workOperations,
  ...questionOperations,
  ...assetOperations,
  ...guidelinesOperations,
  ...candidateOperations,
] as const

export const StaffOperation = Schema.Literals(staffOperations)

export type StaffOperation = typeof StaffOperation.Type

export const occurredAtColumn = 'occurredAt'
export const activitySortColumns = [occurredAtColumn] as const
