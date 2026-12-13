import React from "react";
import { Composition } from "remotion";
import { TukangParkir } from "./videos/tukangparkir/TukangParkir";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TukangParkir"
        component={TukangParkir}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
