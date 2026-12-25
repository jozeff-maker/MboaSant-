export interface ChatHistoryItem {
  role: "user" | "model";
  parts: { text: string }[];
}

export class MboaService {
  async chat(message: string, history: ChatHistoryItem[] = []): Promise<string> {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message, history }),
      });

      const data = (await response.json().catch(() => null)) as
        | { text?: string; error?: string; code?: number }
        | null;

      if (!response.ok) {
        if (response.status === 429) {
          return "Ekiee, le quota d'utilisation est momentanément saturé. Attends quelques secondes ou active une clé avec facturation dans Settings > Secrets pour continuer.";
        }
        if (response.status === 403 || response.status === 401) {
          return "Le service ne répond pas avec la clé actuelle. Vérifie la clé API configurée dans Settings > Secrets.";
        }
        return "Désolé, j'ai un petit souci technique. Réessaie ta question dans un instant.";
      }

      return (
        data?.text ||
        "Désolé, j'ai un petit souci technique. Réessaie un peu."
      );
    } catch {
      return "Ekiee, le réseau me dribble. Reprends ta question mon frère.";
    }
  }
}

export const mboaService = new MboaService();
