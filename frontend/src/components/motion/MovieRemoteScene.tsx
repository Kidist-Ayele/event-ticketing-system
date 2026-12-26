/**
 * Playful animated movie-night scene:
 * Transparent 3D cinema fan mascot pops up holding a remote, fires a glowing amber pulse,
 * powers ON a big cinema screen showing real movie posters ("NOW SHOWING"),
 * and both exit together gracefully (3.2s).
 */
export function MovieRemoteScene() {
  return (
    <div className="remote-stage">
      {/* Big cinema screen that powers ON when the remote clicks */}
      <div className="mini-screen">
        <div className="mini-screen-posters">
          <img src="/images/poster-scifi.jpg" alt="" />
          <img src="/images/poster-marathon.jpg" alt="" />
          <img src="/images/poster-football.jpg" alt="" />
        </div>
        <div className="mini-screen-scrim" />
        <div className="mini-screen-flash" />
        <span className="mini-screen-label">
          <span className="screen-live-dot" />
          NOW SHOWING
        </span>
      </div>

      {/* Amber IR signal pulse shooting from remote to screen */}
      <span className="remote-signal" />

      {/* Transparent 3D cinema fan mascot */}
      <img
        src="/images/movie-remote.png"
        alt=""
        className="remote-person-img"
      />
    </div>
  );
}
