import React from "react";
import { Composition } from "remotion";
import { PenjagaSekolah } from "./videos/bel/PenjagaSekolah";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PenjagaSekolah"
        component={PenjagaSekolah}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
