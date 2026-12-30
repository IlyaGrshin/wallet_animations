import { useEffect, useImperativeHandle, useRef } from "react"

import { createPlayer } from "../../lib/metalIcon/player"

// Ties a player to the life of the canvas. Frames are drawn outside React.
export const useMetalIcon = ({ ref, icon, mode, size, autoPlay }) => {
    const canvasRef = useRef(null)
    const playerRef = useRef(null)

    useImperativeHandle(
        ref,
        () => ({ play: () => playerRef.current?.play() }),
        []
    )

    useEffect(() => {
        const player = createPlayer(canvasRef.current)
        playerRef.current = player
        return () => player.destroy()
    }, [])

    useEffect(() => {
        playerRef.current.update({ icon, mode, size, autoPlay })
    }, [icon, mode, size, autoPlay])

    return canvasRef
}
