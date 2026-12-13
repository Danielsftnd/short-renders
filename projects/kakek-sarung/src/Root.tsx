import React from "react";
import { Composition } from "remotion";
import { KakekSarung } from "./videos/sarung/KakekSarung";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KakekSarung"
        component={KakekSarung}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
