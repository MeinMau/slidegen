import Automizer, { modify } from "pptx-automizer/dist";
import { ColorTypes, SlideNoPodiumTypes, SlidePodiumTypes } from "../utils/types";
import path from "path";
import { downloadAvatar } from "../utils/AvatarUtils";
const { REST } = require('@discordjs/rest')

const rest = new REST().setToken('TOKEN')

export class SlideGenerator {
    constructor({ players, eliminations, options, filename, callbackFunc }) {
        this.players = players;
        this.eliminations = eliminations;
        this.slideCount = 0;
        this.filename = filename;
        this.options = options;
        this.callbackFunc = callbackFunc;
    }

    async createPresentation() {

        try {
            const automizer = new Automizer({
                templateDir: path.resolve('./templates'),
                statusTracker: () => { },
                mediaDir: path.resolve('./media/avatars'),
                removeExistingSlides: true,
                cleanup: false,
                useCreationIds: false,
            });

            const pres = automizer
                .loadRoot(this.options.hdtemplate ? 'roothd.pptx' : 'root.pptx')
                .load(`${this.filename}.pptx`, 'slides')
                .loadMedia('0.png')

            var info;
            try {
                info = await pres.getInfo();
            } catch (error) {
                throw new Error('Template is not compatible with this tool.\nRead the guide for more information.');
            }

            this.slideCount = info.slidesByTemplate('slides').length;
            await this.generateSlides(pres);
            const stream = await pres.stream();
            const buffer = await new Promise((resolve, reject) => {
                const chunks = [];
                stream.on("data", chunk => chunks.push(chunk));
                stream.on("end", () => resolve(Buffer.concat(chunks)));
                stream.on("error", reject);
            });
            
            return buffer

        } catch (error) {
            throw new Error(error);
        }
    }

    getColorText(score) {
        if (score == 10) return ColorTypes.PERFECT
        else if (score >= 9) return ColorTypes.AMAZING
        else if (score <= 3.75) return ColorTypes.BAD
        else return ColorTypes.REGULAR
    }

    async replacePlaceholders(pres, slide, player, index) {
        const elementIds = await slide.getAllTextElementIds();
        const replaceObjects = [
            { replace: 'r', by: { text: player.position.toString() }, },
            { replace: 'avg', by: { text: player.average.toString() }, },
            { replace: 'name', by: { text: player.username, }, },
            { replace: 'sdv', by: { text: player.standard } },
            ...(player.subs.flatMap((sub, index) => [
                { replace: `judge${index + 1}`, by: { text: sub.judge, }, },
                { replace: `song${index + 1}`, by: { text: sub.song, }, },
                { replace: `score${index + 1}`, by: { text: sub.score.toString(), style: { color: { type: 'srgbClr', value: this.getColorText(sub.score) } } }, },
                { replace: `review${index + 1}`, by: { text: sub.review, }, }
            ]))
        ];

        for (const elementId of elementIds) {
            slide.modifyElement(
                elementId,
                modify.replaceText(
                    replaceObjects,
                    { openingTag: '{', closingTag: '}', },
                ),
            );
        }

        if (this.options.avatars) {
            const imageElements = await slide.getAllElements();
            var imageElement = imageElements.filter((element) => element.type === 'pic');
            if (imageElement[imageElement.length - 1]) {
                slide.modifyElement(imageElement[imageElement.length - 1],
                    modify.setRelationTarget(`${player.avatarPath}.png`)
                );
            }
        }
        let percentage = (((100 / this.players.length) * index))
        this.callbackFunc(percentage + 2.8);
    }

    determineSlideType(type, position, eliminations, totalPlayers) {
        if (position == 1) return type.GOLD;
        else if (position == 2 && type.IRON) return type.IRON;
        else if (position == 3 && type.BRONZE) return type.BRONZE
        else if ((totalPlayers - eliminations) < position) return type.ELIMINATED
        else return type.REGULAR
    }

    async generateSlides(pres) {
        var type;
        var lastPlayer = null;

        if (this.slideCount == 3) type = SlideNoPodiumTypes
        else if (this.slideCount == 5) type = SlidePodiumTypes
        else throw new Error('There must be 3 or 5 slides in the presentation.\nRead the guide for more information.');

        for (const [index, player] of this.players.entries()) {
            if (this.options.slidetie && lastPlayer && lastPlayer.average == player.average && lastPlayer.standard == player.standard) {
                player.position = lastPlayer.position;
            }

            if (this.options.avatars) {
                player.avatarPath = await downloadAvatar(rest, player.userID) || '0';
                if (player.avatarPath !== '0') pres.loadMedia(`${player.avatarPath}.png`)
            }

            const slideType = this.determineSlideType(type, player.position, this.eliminations, this.players.length);
            await pres.addSlide('slides', slideType, async (slide) => {
                await this.replacePlaceholders(pres, slide, player, index);
            });

            lastPlayer = player;
        }
    }
}