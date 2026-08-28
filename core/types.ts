/**
 * core/types.ts
 *
 * Podyum'un tüm modüllerinin paylaştığı temel tip tanımları.
 * KURAL: Bu dosya başka hiçbir modülü import ETMEZ. Herkes buna bağımlı,
 * bu hiçbir şeye bağımlı değil. Bir tipi değiştirmek gerektiğinde
 * bakılacak tek yer burasıdır.
 */

// ---- Görev tipi ------------------------------------------------------

/** Kullanıcının brief'i hangi kategoriye giriyor. Yeni kategori eklemek
 *  için sadece bu union'ı genişletmek yeterli. */
export type TaskType = "text" | "code" | "analysis" | "general";

// ---- Sağlayıcı / Model -------------------------------------------------

/** Desteklenen AI sağlayıcıları. providers/ modülündeki her dosya
 *  bu id'lerden birine karşılık gelir. */
export type ProviderId = "openai" | "anthropic" | "google" | "deepseek";

export interface ModelInfo {
  id: string;              // ör: "gpt-5.2", "claude-sonnet-5"
  providerId: ProviderId;
  displayName: string;     // perde açıldığında gösterilecek isim
}

// ---- Kulvar (Lane) ------------------------------------------------------

/** Ekranda gösterilen kulvar etiketleri. Sabit tutuyoruz (A-D),
 *  4'ten fazla kulvar istenirse burası genişler. */
export type LaneLabel = "A" | "B" | "C" | "D";

/** Bir yarış başlarken hangi kulvara hangi model atandı — bu bilgi
 *  perde açılana kadar UI katmanına gösterilmez (kör test kuralı). */
export interface LaneAssignment {
  lane: LaneLabel;
  model: ModelInfo;
}

// ---- Brief (görev) ------------------------------------------------------

export interface Brief {
  id: string;
  prompt: string;
  taskType: TaskType;
  createdAt: string;       // ISO 8601
  userId: string;
}

// ---- Akış (streaming) çıktısı --------------------------------------------

/** race-engine bir modelden token geldikçe bu şekli üretir, UI da
 *  bunu tüketip ekrana basar. */
export interface LaneStreamChunk {
  lane: LaneLabel;
  textDelta: string;
  done: boolean;
  errorMessage?: string;
}

// ---- Yarış sonucu ---------------------------------------------------------

export interface LaneOutput {
  lane: LaneLabel;
  fullText: string;
  latencyMs: number;
  tokenCount?: number;
}

export interface RaceResult {
  briefId: string;
  assignments: LaneAssignment[];   // gizli tutulan gerçek atama
  outputs: LaneOutput[];
  selectedLane?: LaneLabel;        // kullanıcının kör seçimi
  revealedAt?: string;             // perde ne zaman açıldı
  finishedAt: string;
}

// ---- Kullanıcının kişisel istatistiği (v2 - stats/ modülü kullanacak) ----

export interface ModelWinRate {
  modelId: string;
  taskType: TaskType;
  wins: number;
  totalRaces: number;
}
