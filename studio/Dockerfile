FROM python:3.12-bookworm
ENV DEBIAN_FRONTEND=noninteractive PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends blender libegl1 libegl-mesa0 libgl1-mesa-dri libgl1 ffmpeg inkscape libcairo2-dev libpango1.0-dev pkg-config build-essential fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
RUN pip install "manim==0.19.0" "docling>=2,<3" "boto3>=1.35,<2"
WORKDIR /workspace
CMD ["sh","-c","blender --version && ffmpeg -version && manim --version && inkscape --version"]
