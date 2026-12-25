const loaders = {
    apple: () => import("./apple"),
    material: () => import("./material"),
}

const pending = new Map()
const failed = new Set()

export const loadLottieIcons = (skin) => {
    if (!pending.has(skin)) {
        const load = loaders[skin] || loaders.apple
        const icons = load().then((module) => module.default)
        icons.catch(() => failed.add(skin))
        pending.set(skin, icons)
    }

    return pending.get(skin)
}

// Lets the next mount retry a failed download. Call it only after an error
// boundary has caught the failure: dropping the promise as soon as it rejects
// would make use() suspend on a new request on every retry, forever.
export const forgetFailedLottieIcons = () => {
    failed.forEach((skin) => pending.delete(skin))
    failed.clear()
}
