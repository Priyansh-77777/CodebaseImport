import { useParams } from "wouter";
import { GameRoom } from "../components/GameRoom";

export default function Game() {
  const { roomCode } = useParams<{ roomCode: string }>();
  
  if (!roomCode) {
    return <div>Invalid room code</div>;
  }

  return <GameRoom roomCode={roomCode} />;
}
