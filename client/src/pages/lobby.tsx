import { useParams } from "wouter";
import { GameLobby } from "../components/GameLobby";

export default function Lobby() {
  const { roomCode } = useParams<{ roomCode: string }>();
  
  if (!roomCode) {
    return <div>Invalid room code</div>;
  }

  return <GameLobby roomCode={roomCode} />;
}
