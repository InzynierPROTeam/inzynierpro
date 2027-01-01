import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE staff_permissions (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission text NOT NULL CHECK (permission IN ('sources:manage','team:manage','chambers:manage','work_items:handle','content:edit','content:verify','content:publish')),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, permission)
  )`
  yield* sql`CREATE TABLE staff_activity (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    actor_kind text NOT NULL CHECK (actor_kind IN ('account','bootstrap')),
    actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    operation text NOT NULL CHECK (operation IN (
      'start_eli_build','publish_exam_blueprint','publish_exam_blueprint_version','assign_exam_blueprint','create_oral_category','edit_oral_category','delete_oral_category','set_oral_category_paths','reorder_path_oral_categories','edit_specialization','edit_qualification_kind','edit_qualification_scope','create_path','create_specialization','create_qualification_kind','create_qualification_scope','set_path_publication','create_syllabus_series','create_syllabus_edition','save_syllabus_interpretation','read_syllabus_edition','reorder_path_documents','confirm_syllabus_review','create_edition','edit_edition','discard_edition','save_unit','remove_unit',
      'record_relocation','publish_edition','publish_reviewed_edition','analyze_edition_impact',
      'set_current_edition','change_edition_sharing','create_document','edit_document',
      'add_team_member','change_team_member_access','remove_team_member','bootstrap_staff',
      'assign_work','prioritize_work','note_work','change_work_status','create_task','merge_work',
      'move_source','detach_source','assess_recall','redact_field','confirm_reference_check',
      'decide_no_reference_impact','restore_field','create_written_question','open_written_draft',
      'save_written_draft','verify_written_draft','publish_written_draft',
      'withdraw_written_revision','discard_written_draft','release_written_draft','set_written_question_paths',
      'create_oral_question','open_oral_draft','save_oral_draft','verify_oral_draft',
      'publish_oral_draft','withdraw_oral_revision','discard_oral_draft','release_oral_draft','set_oral_question_paths',
      'reorder_oral_question','add_oral_regional_link','remove_oral_regional_link',
      'create_knowledge_check','open_knowledge_check_draft','save_knowledge_check_draft',
      'publish_knowledge_check_draft','reapprove_knowledge_check',
      'withdraw_knowledge_check_revision','discard_knowledge_check_draft','request_source_pdf',
      'confirm_source_pdf','request_content_upload','confirm_content_upload','submit_candidates','add_candidate','decide_candidate','next_candidates','request_image','decide_image_request','save_editorial_guidelines','propose_written_question','propose_oral_question','propose_knowledge_check','propose_question_fix','clear_compatibility_flag','propose_chamber_update','apply_chamber_update','reject_chamber_update','create_exam_session',
      'edit_exam_session','delete_exam_session','create_district_chamber','edit_district_chamber',
      'delete_district_chamber','check_exam_session','check_district_chamber','create_chamber_office','edit_chamber_office',
      'delete_chamber_office','check_chamber_office','create_chamber_website',
      'edit_chamber_website','delete_chamber_website','check_chamber_website',
      'check_chamber_contacts',
      'create_process_stage',
      'edit_process_stage',
      'check_process_stage',
      'save_stage_date',
      'delete_stage_date',
      'check_stage_date',
      'create_checklist_item',
      'edit_checklist_item',
      'check_checklist_item'
    )),
    target_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    resource_id uuid,
    occurred_at timestamptz(3) NOT NULL,
    CHECK (actor_kind = 'account' OR actor_user_id IS NULL),
    CHECK (target_user_id IS NULL OR resource_id IS NULL)
  )`
  yield* sql`CREATE INDEX staff_activity_by_time ON staff_activity (occurred_at DESC, id DESC)`
  yield* sql`CREATE INDEX staff_activity_by_actor ON staff_activity (actor_user_id, occurred_at DESC, id DESC)`
  yield* sql`CREATE INDEX staff_activity_by_target ON staff_activity (target_user_id) WHERE target_user_id IS NOT NULL`
  yield* sql`CREATE TABLE staff_access_changes (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    actor_kind text NOT NULL CHECK (actor_kind IN ('account','bootstrap','seed')),
    actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    target_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    item text NOT NULL CHECK (item IN ('staff','admin','sources:manage','team:manage','chambers:manage','work_items:handle','content:edit','content:verify','content:publish')),
    change text NOT NULL CHECK (change IN ('added','removed')),
    changed_at timestamptz(3) NOT NULL,
    CHECK (actor_kind = 'account' OR actor_user_id IS NULL)
  )`
  yield* sql`CREATE INDEX staff_access_changes_by_target ON staff_access_changes (target_user_id, changed_at DESC, id DESC)`
  yield* sql`CREATE INDEX staff_access_changes_by_actor ON staff_access_changes (actor_user_id)`
})
