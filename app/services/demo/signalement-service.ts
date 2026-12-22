import { signalementDemoData } from '~/data/demo/signalement-demo'
import type { ModerationDecision, ModerationResult, Signalement } from '~/types/signalement'

const DEMO_DELAY_MS = 300
const wait = (duration = DEMO_DELAY_MS) => new Promise<void>(resolve => setTimeout(resolve, duration))

/** In-memory demo adapter. Replace it when the backend report API is available. */
export const useSignalementDemoService = () => {
  // Keep mutations scoped to the Pinia instance/request. Never share demo state
  // through a module-level array during SSR or between users.
  const records: Signalement[] = signalementDemoData.map(item => ({
    ...item,
    contenu: { ...item.contenu },
    reportedBy: { ...item.reportedBy },
  }))

  async function list(): Promise<Signalement[]> {
    await wait()
    return [...records]
  }

  async function getById(id: string): Promise<Signalement | null> {
    await wait(180)
    return records.find(signalement => signalement.id === id) ?? null
  }

  async function process(decision: ModerationDecision): Promise<ModerationResult> {
    await wait(350)
    const signalement = records.find(item => item.id === decision.signalementId)
    if (!signalement) return { success: false, message: 'Signalement introuvable' }

    signalement.status = decision.action === 'rejected' ? 'rejected' : 'processed'
    signalement.processedAt = new Date().toISOString()
    signalement.moderationAction = decision.action
    signalement.moderationComment = decision.comment
    signalement.moderatorId = 'demo-manager'
    signalement.moderatorName = 'Gestionnaire de démonstration'

    const messages: Record<string, string> = {
      content_disabled: 'Contenu désactivé avec succès',
      content_deleted: 'Contenu supprimé définitivement',
      formateur_suspended: 'Formateur suspendu avec succès',
      rejected: 'Signalement rejeté',
      processed: 'Signalement marqué comme traité',
    }

    return { success: true, message: messages[decision.action] ?? 'Action effectuée' }
  }

  return { list, getById, process }
}
