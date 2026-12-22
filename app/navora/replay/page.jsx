import RunReplay from '../../../components/run-replay.jsx';
import '../demo/race.css';

export const metadata = {title:'Navora — A real run, replayed',description:'Step through a recorded Navora run from its event ledger: planning, a failed integration, diagnosis, a scoped retry and a human merge approval.'};

export default function ReplayPage() { return <RunReplay/>; }
