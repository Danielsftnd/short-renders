import React from "react";
import { Composition } from "remotion";
import { NenekTikar } from "./videos/tikar/NenekTikar";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="NenekTikar"
        component={NenekTikar}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
