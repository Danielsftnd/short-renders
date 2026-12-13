import React from "react";
import { Composition } from "remotion";
import { IbuWisuda } from "./videos/wisuda/IbuWisuda";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="IbuWisuda"
        component={IbuWisuda}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
