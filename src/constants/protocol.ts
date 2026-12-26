// Consensus parameters, read from the api.consts.subspace values of Mainnet and
// Chronos on 23 December 2026 (both networks use the same ones).

/** Bytes of one archived piece: 1 MiB. */
export const PIECE_BYTES = 1048576;
/** One archived segment: 256 pieces, of which 128 are source data. */
export const SEGMENT_BYTES = 256 * PIECE_BYTES;
export const PIECES_PER_SECTOR = 1000;
export const TARGET_BLOCK_SECONDS = 6;
/** Blocks between two difficulty (solution range) adjustments. */
export const ERA_BLOCKS = 2016;
/** One block plus nine expected votes. */
export const SOLUTIONS_PER_BLOCK = 10;
