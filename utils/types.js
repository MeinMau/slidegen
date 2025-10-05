/**
 * Class representing a player.
 */
export class Player {
   /**
     * Create a player.
     * @param {string} username - The player's username.
     * @param {number} average - The player's average score.
     * @param {Sub[]} subs - The player's submissions.
     */
    constructor(username, average, standard, subs, userID = '') {
        /** @type {string} */
        this.username = username;
        /** @type {number} */
        this.average = average;
        /** @type {number} */
        this.standard = standard;
        /** @type {number} */
        this.position = 0;
        /** @type {Sub[]} */
        this.subs = subs;
        /** @type {string} */
        this.userID = userID;
        /** @type {string} */
        this.avatarPath = '';
    }
}

/**
 * Class representing a submission.
 */
export class Sub {
    /**
     * Create a submission.
     * @param {string} judge - The judge's name.
     * @param {string} song - The song name.
     * @param {number} score - The score given.
     * @param {string} review - The review text.
     */
    constructor(judge, song, score, review) {
        /** @type {string} */
        this.judge = judge;
        /** @type {string} */
        this.song = song;
        /** @type {number} */
        this.score = score;
        /** @type {string} */
        this.review = review;

    }
}

export const ColorTypes = {
    PERFECT: 'FFD966',
    AMAZING: '8CDD67',
    REGULAR: 'FFFFFF',
    BAD: 'E06666',
}

export const SlidePodiumTypes = {
    GOLD: 1,
    IRON: 2,
    BRONZE: 3,
    REGULAR: 4,
    ELIMINATED: 5
}

export const SlideNoPodiumTypes = {
    GOLD: 1,
    REGULAR: 2,
    ELIMINATED: 3
}

// export const SortingType = {
//     BestToWorst: 1,
//     WorstToBest: 2,
//     ClosestToFive: 3,
//     NoSorting: 4
// }