{
  description = "Hvað er í bíó?";
  inputs.nixpkgs = {
    url = "github:NixOS/nixpkgs?ref=nixos-unstable";
  };

  outputs =
    {
      self,
      nixpkgs,
      systems,
    }:
    let
      eachSystem =
        f: nixpkgs.lib.genAttrs (import systems) (system: f system nixpkgs.legacyPackages.${system});

      systemOutputs = eachSystem (
        _system: pkgs:
        let
          hvaderibio = pkgs.callPackage ./package.nix { };
          shellFiles = [
            "*.sh"
            "*.bash"
            "*.envrc"
            "*.envrc.*"
          ];
          formatter = pkgs.treefmt.withConfig {
            settings = {
              tree-root-file = "flake.nix";
              formatter = {
                deadnix = {
                  command = pkgs.lib.getExe pkgs.deadnix;
                  includes = [ "*.nix" ];
                  options = [ "--edit" ];
                };
                nixfmt = {
                  command = pkgs.lib.getExe pkgs.nixfmt;
                  includes = [ "*.nix" ];
                };
                shellcheck = {
                  command = pkgs.lib.getExe pkgs.shellcheck;
                  includes = shellFiles;
                };
                shfmt = {
                  command = pkgs.lib.getExe pkgs.shfmt;
                  includes = shellFiles;
                  options = [ "-w" ];
                };
              };
              excludes = [
                "*.lock"
                "*.diff"
                "*.patch"
                "package-lock.json"
                "go.mod"
                "go.sum"
                ".gitattributes"
                ".gitignore"
                ".gitmodules"
                ".hgignore"
                ".svnignore"
                "LICENSE"
                "*.png"
                "*.jpg"
                "*.zip"
                "*.touchosc"
                "*.pdf"
                "*.svg"
                "*.ico"
                "*.webp"
                "*.gif"
              ];
            };
          };
        in
        {
          inherit formatter;
          checks = {
            formatting = formatter.check self;
            package = hvaderibio;
            picker-model =
              pkgs.runCommand "picker-model-check"
                {
                  nativeBuildInputs = [
                    pkgs.bash
                    pkgs.tlaplus
                  ];
                }
                ''
                  bash ${./specs/picker}/check.sh
                  touch $out
                '';
            # Type checks, lint and unit tests need the whole tree, not just
            # the files the site is built from.
            npm = hvaderibio.overrideAttrs {
              pname = "hvaderibio-npm-check";
              src = self;
              preBuild = "echo '[]' > static/movies.json";
              buildPhase = ''
                runHook preBuild
                npm run check
                npm test
                runHook postBuild
              '';
              installPhase = "touch $out";
              # The site's install check inspects the built pages; this
              # derivation builds none.
              doInstallCheck = false;
            };
          };
          packages.default = hvaderibio;
          devshell.default = pkgs.mkShell {
            inputsFrom = [ hvaderibio ];
          };
        }
      );
    in
    {
      packages = nixpkgs.lib.mapAttrs (_system: outputs: outputs.packages) systemOutputs;
      devShells = nixpkgs.lib.mapAttrs (_system: outputs: outputs.devshell) systemOutputs;
      formatter = nixpkgs.lib.mapAttrs (_system: outputs: outputs.formatter) systemOutputs;
      checks = nixpkgs.lib.mapAttrs (_system: outputs: outputs.checks) systemOutputs;
    };
}
