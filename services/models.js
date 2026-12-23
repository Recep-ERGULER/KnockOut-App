// services/models.js
// Veri modelinin JSDoc tanımları. Çalışma zamanı doğrulamaları workoutLogic.js içindedir.

/**
 * @typedef {Object} Exercise
 * @property {string} id
 * @property {string} name
 * @property {number} sets
 * @property {string} reps
 * @property {string} rest
 * @property {boolean} [usesWeight]
 * @property {string} [trackingType]
 * @property {number} [workSeconds]
 * @property {string} [description]
 * @property {string} [purpose]
 * @property {string} [exerciseKey]
 */

/**
 * @typedef {Object} Program
 * @property {string} id
 * @property {string} title
 * @property {Exercise[]} exercises
 * @property {boolean} [isCustom]
 * @property {boolean} [deleted]
 * @property {string} [description]
 * @property {string} [icon]
 */

/**
 * @typedef {Object} SetRecord
 * @property {string} exerciseId
 * @property {string} name
 * @property {number} set
 * @property {number} reps
 * @property {number} weight
 * @property {number} seconds
 * @property {'round' | 'strength'} type
 * @property {number} [meters] mesafeli harekette ("30 m") setin mesafesi
 */

/**
 * @typedef {Object} Workout
 * @property {string} id
 * @property {string} date ISO 8601
 * @property {string} categoryId
 * @property {string} categoryTitle
 * @property {number} duration saniye
 * @property {Object<string, number | string>} weights
 * @property {SetRecord[]} [sets]
 * @property {number} [plannedSets] programın planlanan toplam seti (puan hesabı için)
 * @property {number} [weeklyGoal] kaydedildiği andaki haftalık hedef (plan gün sayısı; haftalık bonus için)
 * @property {boolean} [deleted]
 * @property {boolean} [legacy]
 */

/**
 * @typedef {Object} Profile
 * @property {string} [displayName]
 * @property {string} [email]
 * @property {string} [weight]
 * @property {Object<string, number | null>} [weightLog] kilo takibi: gün (YYYY-AA-GG) → kg; null silinmiş kayıt
 * @property {number | null} [targetWeight] hedef kilo (kg)
 * @property {number | null} [targetFrom] hedef konduğu andaki kilo (ilerleme çubuğunun başlangıcı)
 * @property {string} [height]
 * @property {string} [age]
 * @property {boolean} [isPublic]
 * @property {Object<string, number>} [prs] gösterilen (hesaplanmış) rekorlar
 * @property {Object<string, number>} [manualPrs] elle girilen rekorlar
 * @property {Object<string, number>} [workoutPrs] yalnızca antrenmanlardan gelen rekorlar (liderlik tablosu bunları kullanır)
 * @property {Object<string, string>} [prResetAt] hareket adı → ISO tarih; bu tarihe kadarki antrenmanlar o rekoru etkilemez
 * @property {{ totalWorkouts: number, totalWeight: number }} [stats]
 */

/**
 * Devam eden antrenman taslağı (yalnızca cihazda).
 * @typedef {Object} Draft
 * @property {string} id
 * @property {Program} program
 * @property {number} index
 * @property {number} set
 * @property {'prepare' | 'exercise' | 'rest' | 'finished'} phase
 * @property {number} phaseStartedAt
 * @property {number} phaseSeconds
 * @property {number} elapsed
 * @property {number} startedAt
 * @property {number | null} pausedAt
 * @property {SetRecord[]} sets
 * @property {Object<string, string>} [weights]
 */

/**
 * @typedef {Object} Pending
 * @property {'workouts' | 'programs' | 'profile'} kind
 * @property {string} id
 * @property {string} version
 */

/**
 * @typedef {Object} Account
 * @property {1} schema
 * @property {Profile} profile
 * @property {Workout[]} workouts
 * @property {Program[]} programs
 * @property {Draft | null} draft
 * @property {Pending[]} pending
 * @property {boolean} cloudReady
 * @property {boolean} migrationDone
 * @property {boolean} legacyHistoryAvailable
 * @property {{ workouts?: number, programs?: number }} [syncCursor] son okunan bulut değişikliği (ms)
 */

export {};
