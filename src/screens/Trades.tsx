import { back } from '../router'
import { Icon } from '../icons'
import { TradeHistory } from './Profile'

export default function Trades() {
  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1>Trade history</h1>
      </div>
      <TradeHistory />
    </>
  )
}
