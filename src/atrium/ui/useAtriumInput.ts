import { usePlayerInput, type InputController } from '../../controls/usePlayerInput'
import { atriumRuntime, useAtrium } from '../../state/atrium'
import { dialogue } from '../dialogue'
import { flow } from '../flow'

/** The Grand Atrium's rules for the shared input layer. */
const atriumController: InputController = {
  freeNow() {
    const s = useAtrium.getState()
    return s.experience === 'FREE_ATRIUM_EXPLORATION' && s.panel === 'none' && s.destination === null && !atriumRuntime.inputBlocked
  },
  escape() {
    const s = useAtrium.getState()
    if (s.destination) return
    if (s.panel === 'pause') {
      s.setPanel('none')
      dialogue.resume()
    } else if (s.panel !== 'none') flow.closePanel()
    else if (s.experience && s.experience !== 'PORTAL_TRANSITION' && s.experience !== 'JOURNEY_TRANSITION') {
      dialogue.pause()
      s.setPanel('pause')
    }
  },
  interact() {
    const s = useAtrium.getState()
    if (!s.prompt) return false
    flow.interact(s.prompt)
    return true
  },
  reset: () => flow.resetPosition(),
  lockLost() {
    dialogue.pause()
    useAtrium.getState().setPanel('pause')
  },
  setLocked: (b) => useAtrium.getState().setPointerLocked(b),
  onPanelOpen: (cb) =>
    useAtrium.subscribe((s, prev) => {
      if (s.panel !== 'none' && prev.panel === 'none') cb()
    }),
}

/**
 * Keyboard, mouse and pointer-lock input for the atrium (see usePlayerInput):
 *  - WASD / ZQSD / arrows to move (left/right arrows turn), Shift to walk faster
 *  - click the view to lock the pointer and look with the mouse (or drag to look)
 *  - E / Enter to interact, R to reset, Esc to pause or close
 */
export function useAtriumInput() {
  usePlayerInput(atriumController)
}
