import React from "react";
import { Composition } from "remotion";
import { AnakKelereng } from "./videos/kelereng/AnakKelereng";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AnakKelereng"
        component={AnakKelereng}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
