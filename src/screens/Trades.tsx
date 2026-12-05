import { back } from '../router'
import { TradeHistory } from './Profile'

export default function Trades() {
  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back">‹</button>
        <h1>Trades</h1>
      </div>
      <TradeHistory />
    </>
  )
}
