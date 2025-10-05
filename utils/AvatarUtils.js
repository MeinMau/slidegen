import * as fs from 'fs'
import path from 'path'
const { Routes } = require('discord-api-types/v9')

export async function downloadAvatar(rest, id) {
    try {
        const fetchUser = async id => rest.get(Routes.user(id))
        const user = await fetchUser(id)
        if (!user) return null

        const hash = user.avatar
        const url = `https://cdn.discordapp.com/avatars/${id}/${hash}.png?size=2048`;
        const avatarPath = path.resolve('./media/avatars', `${id}${hash}.png`)

        if (fs.existsSync(avatarPath)) {
            return `${id}${hash}`;
        }

        await fs.promises.mkdir(path.dirname(avatarPath), { recursive: true });

        const response = await fetch(url);
        if (!response.ok) {
            return null;
        }

        const buffer = await response.arrayBuffer();
        await fs.promises.writeFile(avatarPath, Buffer.from(buffer));

        return `${id}${hash}`;
    } catch (error) {
        return `0`;
    }
}



