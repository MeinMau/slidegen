import pako from "pako";
import { Player, Sub } from "../utils/types";
import { fetchEventSource } from "@microsoft/fetch-event-source";

class GameLogic {
    players;
    judges;
    eliminations;

    constructor() {
        this.players = [];
        this.judges = [];
        this.eliminations = 0;
    }

    async startGame(parameters) {
        try {
            this.judges = parameters.judges;
            this.eliminations = parameters.eliminations;
            const val = this.validatePlayers(parameters);
            this.sortPlayers(parameters.options);
        } catch (error) {
            throw error;
        }
    }

    validatePlayers(parameters) {

        const { jSheet, sSheet } = parameters;

        if (sSheet.length > 300) throw new Error('Higher than 300 players. Please contact meinmau for further assistance.')

        for (let i = 0; i < sSheet.length; i++) {
            // Grabs username from the staff sheets

            const username = Object.values(sSheet[i])[1]
            if (!username) throw new Error('Submit a proper staff sheet.\nPlayers out of boundaries.')

            let userID = '';
            if (parameters.options.avatars) {
                userID = Object.values(sSheet[i])[Object.keys(sSheet[i]).length - 1]
                if (typeof userID == 'string') {
                    if (userID.match("[0-9]+") == null) {
                        throw new Error('Invalid setup for avatar generation. Check guide for more information.')
                    }
                } else if (typeof userID != 'number') {
                    throw new Error('Invalid setup for avatar generation. Check guide for more information.')
                }
            }

            //Data has the +1 because it begins in 0 and the
            //Data has the +1 because it begins in 0 and the judge sheets has to begin from 1
            const averageKey = Object.keys(jSheet[i + 1])[Object.keys(jSheet[i]).length - 2]
            const sdKey = Object.keys(jSheet[i + 1])[Object.keys(jSheet[i]).length - 1]
            const average = jSheet[i + 1][`${averageKey}`]
            const standard = jSheet[i + 1][`${sdKey}`]

            let subs = this.judges.map((judge, index) => {
                return new Sub(
                    judge,
                    jSheet[i + 1][judge], // For the song name, normally it comes as JudgeName: NameSong
                    jSheet[i + 1][`__EMPTY_${index * 3 + 1}`], // This comes off hard, hardcoding so it is like __EMPTY_1, __EMPTY_4.. _7
                    jSheet[i + 1][`__EMPTY_${index * 3 + 2}`] // This comes off hard, hardcoding so it is like __EMPTY_2, __EMPTY_5.. _8
                );
            });

            const player = new Player(username.toString(), average, standard, subs, userID);
            console.log(player)
            console.log(jSheet[i + 1])
            this.players.push(player)
        }

        return true;
    }

    sortPlayers(options) {
        const comparators = {
            best2worst: (a, b) => b.average === a.average ? a.standard - b.standard : b.average - a.average,
            worst2best: (a, b) => b.average === a.average ? a.standard - b.standard : a.average - b.average,
            closest2five: (a, b) => Math.abs(a.average - 5) === Math.abs(b.average - 5) ? a.standard - b.standard : Math.abs(a.average - 5) - Math.abs(b.average - 5),
            h2ldev: (a, b) => b.standard - a.standard,
            l2hdev: (a, b) => a.standard - b.standard,
            nosorting: (a, b) => 0,
        };

        const comparator = comparators[options.sorting];

        if (comparator) {
            this.players.sort(comparator);
        } else if (options.sorting !== 'noSorting') {
            throw error("No valid sorting option selected.")
        }

        this.players.forEach((player, index) => {
            player.position = index + 1;
        });
    }

    async trySlides(parameters, setPercent) {
        const jsonData = {
            players: this.players,
            eliminations: this.eliminations,
            options: parameters.options
        }

        var sendData = { data: jsonData, template: Buffer.from(parameters.template).toString('base64') }

        const abortController = new AbortController();

        window.addEventListener('beforeunload', () => {
            abortController.abort();
        });

        try {
            let base64Data = '';

            await fetchEventSource("/api/getSlides", {
                method: 'POST',
                body: JSON.stringify(sendData),
                signal: abortController.signal,
                openWhenHidden: true,
                onmessage: (event) => {
                    if (event.event === 'progress') {
                        setPercent(event.data)
                    }

                    if (event.event === 'buffer') {
                        base64Data = event.data; // Accumulate base64 data
                    }

                    if (event.event === 'end') {
                        if (base64Data) {
                            const isValidBase64 = /^[a-zA-Z0-9+/]*={0,2}$/.test(base64Data);
                            if (!isValidBase64) {
                                console.error('Invalid base64 data:', base64Data);
                                return;
                            }

                            const binaryString = window.atob(base64Data);
                            const len = binaryString.length;
                            const bytes = new Uint8Array(len);

                            for (let i = 0; i < len; i++) {
                                bytes[i] = binaryString.charCodeAt(i);
                            }

                            const blob = new Blob([bytes], { type: 'application/octet-stream' });
                            const url = URL.createObjectURL(blob);

                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'Slides.pptx';
                            document.body.appendChild(a);
                            a.click();

                            // Clean up
                            document.body.removeChild(a);
                            URL.revokeObjectURL(url);
                        }
                    }
                },
                onerror: (event) => {
                    if (error.name === 'AbortError') {
                        console.log('Fetch aborted due to page unload.');
                    } else {
                        throw new Error("Error at fetching slides.\nContact meinmau for further assistance.")
                    }
                }

            });
        } catch (error) {
            throw new Error("Error at fetching slides.\nContact meinmau for further assistance.")
        }
    }
}

export default GameLogic;
