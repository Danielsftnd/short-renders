import React from "react";
import { Composition } from "remotion";
import { TukangKunci } from "./videos/kunci/TukangKunci";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TukangKunci"
        component={TukangKunci}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
