use anchor_lang::prelude::*;

// Replace with the program ID produced by `anchor keys list` / `anchor deploy`.
declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod meditrail_proofs {
    use super::*;

    /// Anchors a non-identifying integrity proof.
    ///
    /// Never pass patient names, diagnoses, file contents, phone numbers,
    /// or other personally identifying information to this instruction.
    pub fn anchor_proof(
        ctx: Context<AnchorProof>,
        subject_tag: [u8; 16],
        content_hash: [u8; 32],
        event_type: u8,
    ) -> Result<()> {
        let proof = &mut ctx.accounts.proof;
        proof.authority = ctx.accounts.authority.key();
        proof.subject_tag = subject_tag;
        proof.content_hash = content_hash;
        proof.event_type = event_type;
        proof.created_at = Clock::get()?.unix_timestamp;
        proof.bump = ctx.bumps.proof;
        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(subject_tag: [u8; 16])]
pub struct AnchorProof<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + 32 + 16 + 32 + 1 + 8 + 1,
        seeds = [b"proof", authority.key().as_ref(), &subject_tag],
        bump
    )]
    pub proof: Account<'info, Proof>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[account]
pub struct Proof {
    /// Authority submitting the proof. In production this should be a
    /// platform service key or a carefully designed patient-controlled key.
    pub authority: Pubkey,

    /// Random, non-identifying subject tag used to derive the PDA.
    pub subject_tag: [u8; 16],

    /// SHA-256 digest of the off-chain document or consent payload.
    pub content_hash: [u8; 32],

    /// 0 = record, 1 = consent, 2 = revocation, 3 = audit reference.
    pub event_type: u8,

    pub created_at: i64,

    pub bump: u8,
}
