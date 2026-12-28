import { Tabs } from '@base-ui/react/tabs'
import { Dices, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useChoreActions } from '../chores/activity'
import type { Member } from '../chores/types'
import { Modal } from '../chores/ui'
import { AvatarSvg } from './AvatarSvg'
import { defaultAvatar, OPTIONS, randomAvatar, type AvatarConfig } from './types'

const LABELS: Record<string, string> = {
  short: 'Short', buzz: 'Buzz', curly: 'Curly', long: 'Long', bun: 'Bun', mohawk: 'Mohawk', wavy: 'Wavy', bob: 'Bob', bald: 'Bald',
  round: 'Round', happy: 'Happy', sleepy: 'Sleepy', wink: 'Wink', sparkle: 'Sparkle',
  soft: 'Soft', raised: 'Raised', focused: 'Focused', none: 'None',
  smile: 'Smile', grin: 'Grin', neutral: 'Neutral', open: 'Wow', tongue: 'Cheeky',
  stubble: 'Stubble', mustache: 'Mustache', beard: 'Beard',
  glasses: 'Glasses', sunglasses: 'Shades', headphones: 'Headphones', cap: 'Cap', earrings: 'Earrings', headband: 'Headband',
  hoodie: 'Hoodie', tee: 'T-shirt', collar: 'Shirt', jacket: 'Jacket', overalls: 'Overalls',
  breathe: 'Breathe', bounce: 'Bounce', wave: 'Wave', float: 'Float', still: 'Still',
}

/** Edit one member's avatar: live animated preview, tabs per feature, randomize / reset. */
export function AvatarEditor({ member, onClose }: { member: Member; onClose: () => void }) {
  const act = useChoreActions()
  const [cfg, setCfg] = useState<AvatarConfig>(member.avatar ?? defaultAvatar(member.id))
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => setCfg((c) => ({ ...c, [k]: v }))

  /** Option tiles render a mini avatar with that one property changed. */
  const Tiles = <K extends keyof AvatarConfig>({ k, values }: { k: K; values: readonly AvatarConfig[K][] }) => (
    <div className="av-tiles">
      {values.map((v) => (
        <button key={String(v)} className={`av-tile${cfg[k] === v ? ' is-on' : ''}`} onClick={() => set(k, v)} title={LABELS[String(v)] ?? String(v)}>
          <AvatarSvg config={{ ...cfg, [k]: v }} size={52} animated={false} />
          <span>{LABELS[String(v)] ?? String(v)}</span>
        </button>
      ))}
    </div>
  )
  const Swatches = ({ k, values }: { k: 'skin' | 'hairColor' | 'outfitColor' | 'background'; values: string[] }) => (
    <div className="av-swatches">
      {values.map((v) => (
        <button
          key={v}
          className={`av-swatch${cfg[k] === v ? ' is-on' : ''}${v === 'transparent' ? ' is-clear' : ''}`}
          style={{ background: v === 'transparent' ? undefined : v }}
          onClick={() => set(k, v)}
          aria-label={v}
        />
      ))}
      <label className="av-swatch av-custom" title="Custom colour">
        <input type="color" value={cfg[k] === 'transparent' ? '#ffffff' : cfg[k]} onChange={(e) => set(k, e.target.value)} />
      </label>
    </div>
  )

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={`${member.name}'s avatar`}
      footer={
        <>
          <button className="btn" onClick={() => setCfg(randomAvatar())}><Dices size={15} /> Surprise me</button>
          <button className="btn" onClick={() => setCfg(defaultAvatar(member.id))}><RotateCcw size={15} /> Reset</button>
          <span className="spacer" />
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => { act.updateAvatar(member, cfg); onClose() }}>Save avatar</button>
        </>
      }
    >
      <div className="av-editor">
        <div className="av-stage">
          <AvatarSvg config={cfg} size={180} />
          <span className="muted small">{LABELS[cfg.motion]} · blinks on its own</span>
        </div>
        <Tabs.Root className="tabs" defaultValue="face">
          <Tabs.List className="tabs-list">
            <Tabs.Tab className="tab" value="face">Face</Tabs.Tab>
            <Tabs.Tab className="tab" value="hair">Hair</Tabs.Tab>
            <Tabs.Tab className="tab" value="style">Style</Tabs.Tab>
            <Tabs.Tab className="tab" value="motion">Motion</Tabs.Tab>
            <Tabs.Indicator className="tab-indicator" />
          </Tabs.List>
          <Tabs.Panel className="tab-panel av-panel" value="face">
            <h4 className="field-label">Skin</h4>
            <Swatches k="skin" values={OPTIONS.skin} />
            <h4 className="field-label">Eyes</h4>
            <Tiles k="eyes" values={OPTIONS.eyes} />
            <h4 className="field-label">Eyebrows</h4>
            <Tiles k="brows" values={OPTIONS.brows} />
            <h4 className="field-label">Mouth</h4>
            <Tiles k="mouth" values={OPTIONS.mouth} />
            <label className="check-row">
              <input type="checkbox" checked={cfg.blush} onChange={(e) => set('blush', e.target.checked)} /> Rosy cheeks
            </label>
          </Tabs.Panel>
          <Tabs.Panel className="tab-panel av-panel" value="hair">
            <h4 className="field-label">Style</h4>
            <Tiles k="hairStyle" values={OPTIONS.hairStyle} />
            <h4 className="field-label">Colour</h4>
            <Swatches k="hairColor" values={OPTIONS.hairColor} />
            <h4 className="field-label">Facial hair</h4>
            <Tiles k="facialHair" values={OPTIONS.facialHair} />
          </Tabs.Panel>
          <Tabs.Panel className="tab-panel av-panel" value="style">
            <h4 className="field-label">Outfit</h4>
            <Tiles k="outfit" values={OPTIONS.outfit} />
            <h4 className="field-label">Outfit colour</h4>
            <Swatches k="outfitColor" values={OPTIONS.outfitColor} />
            <h4 className="field-label">Accessory</h4>
            <Tiles k="accessory" values={OPTIONS.accessory} />
            <h4 className="field-label">Background</h4>
            <Swatches k="background" values={OPTIONS.background} />
          </Tabs.Panel>
          <Tabs.Panel className="tab-panel av-panel" value="motion">
            <h4 className="field-label">Idle animation</h4>
            <div className="av-tiles">
              {OPTIONS.motion.map((m) => (
                <button key={m} className={`av-tile${cfg.motion === m ? ' is-on' : ''}`} onClick={() => set('motion', m)}>
                  <AvatarSvg config={{ ...cfg, motion: m }} size={52} />
                  <span>{LABELS[m]}</span>
                </button>
              ))}
            </div>
          </Tabs.Panel>
        </Tabs.Root>
      </div>
    </Modal>
  )
}
