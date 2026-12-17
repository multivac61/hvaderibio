#!/usr/bin/env bash
set -euo pipefail

source_dir=$(cd "$(dirname "$0")" && pwd)
work_dir=$(mktemp -d)
trap 'rm -rf "$work_dir"' EXIT
cp "$source_dir"/*.cfg "$source_dir"/Picker.tla "$work_dir"/
cd "$work_dir"

for cfg in *.cfg; do
	name=${cfg%.cfg}
	case $name in
	Picker)
		expected_invariant=
		expected_status=0
		;;
	Control)
		expected_invariant=LastChoiceWins
		expected_status=12
		;;
	ReachHeldWhileShut)
		expected_invariant=NeverHeldWhileShut
		expected_status=12
		;;
	ReachLeftWhileHeld)
		expected_invariant=NeverLeftWhileHeld
		expected_status=12
		;;
	ReachReopenWhileHeld)
		expected_invariant=NeverReopenWhileHeld
		expected_status=12
		;;
	ReachSlides)
		expected_invariant=NeverSlides
		expected_status=12
		;;
	*)
		echo "Unexpected model config: $cfg" >&2; exit 1
		;;
	esac

	if output=$(tlc -workers auto -cleanup -config "$cfg" Picker.tla 2>&1); then
		actual_status=0
	else
		actual_status=$?
	fi
	if [[ $actual_status -ne $expected_status ]]; then
		printf '%s\n' "$output" >&2
		echo "$name: TLC exited $actual_status, expected $expected_status" >&2
		exit 1
	fi
	if [[ $expected_status -eq 0 ]]; then
		expected_line='Model checking completed. No error has been found.'
	else
		expected_line="Error: Invariant $expected_invariant is violated."
	fi
	if [[ $output != *"$expected_line"* || $output != *' distinct states found,'* ]]; then
		printf '%s\n' "$output" >&2
		echo "$name: expected result or state count missing" >&2
		exit 1
	fi
	echo "$name: verified"
done
